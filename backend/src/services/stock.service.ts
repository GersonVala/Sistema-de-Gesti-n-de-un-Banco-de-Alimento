// el stock sale de los lotes: lo q queda disponible de cada uno, separando lo vencido
// lo vencido NO es stock: no se puede entregar. pero se muestra aparte para q alguien lo descarte
import type { PipelineStage } from "mongoose";
import { Lote } from "../models/lote.model.js";
import { CATEGORIA_PRODUCTO, Producto } from "../models/producto.model.js";
import { regexDeBusqueda } from "../utils/busqueda.js";
import { ErrorHttp } from "../utils/error-http.js";
import { hoyEnArgentina } from "../utils/fechas.js";
import { filtroDeLista } from "../utils/filtros.js";
import { ORDEN_ALFABETICO } from "../utils/orden.js";
import type { Paginacion } from "../utils/paginacion.js";

const UN_DIA = 24 * 60 * 60 * 1000;
const MAXIMO_DIAS = 60;

export interface FiltrosStock {
  categoria?: unknown;
  busqueda?: unknown;
}

// cuanto hay de cada producto. arranca de Producto (y no de Lote) para filtrar por categoria y nombre
// ANTES de buscar los lotes: si filtras "lacteos", no se suman los lotes del arroz
export async function listar(filtros: FiltrosStock, { pagina, limite, salto }: Paginacion) {
  const condiciones: Record<string, unknown> = {};
  const categoria = filtroDeLista(filtros.categoria, Object.values(CATEGORIA_PRODUCTO), (v) => `La categoría ${v} no existe`);
  if (categoria) condiciones.categoria = categoria;
  const busqueda = regexDeBusqueda(filtros.busqueda);
  if (busqueda) condiciones.nombre = busqueda;

  // vence hoy = todavia se puede entregar. vencido = vencio antes de hoy
  const hoy = hoyEnArgentina();
  const noVencido = { $gte: ["$$lote.fechaVencimiento", hoy] };
  // suma cantidadDisponible de los lotes q cumplen la condicion
  const sumarSi = (condicion: object) => ({
    $sum: { $map: { input: "$lotes", as: "lote", in: { $cond: [condicion, "$$lote.cantidadDisponible", 0] } } },
  });

  const pasos: PipelineStage[] = [
    { $match: condiciones },
    // los lotes de cada producto, solo los q todavia tienen algo (los entregados enteros no suman nada)
    {
      $lookup: {
        from: Lote.collection.name,
        localField: "_id",
        foreignField: "producto",
        pipeline: [{ $match: { cantidadDisponible: { $gt: 0 } } }],
        as: "lotes",
      },
    },
    {
      $project: {
        nombre: 1,
        categoria: 1,
        unidadMedida: 1,
        disponible: sumarSi(noVencido),
        vencido: sumarSi({ $not: [noVencido] }),
        // el vencimiento mas cercano de lo q se puede entregar (lo primero q hay q sacar)
        proximoVencimiento: {
          $min: { $map: { input: { $filter: { input: "$lotes", as: "lote", cond: noVencido } }, as: "lote", in: "$$lote.fechaVencimiento" } },
        },
      },
    },
    // un producto sin nada (ni disponible ni vencido) no es stock: esta solo en el catalogo
    { $match: { $or: [{ disponible: { $gt: 0 } }, { vencido: { $gt: 0 } }] } },
    { $sort: { nombre: 1 } },
    // $facet = dos resultados de una misma pasada: la pagina y el total (el total depende del $match de arriba)
    { $facet: { stock: [{ $skip: salto }, { $limit: limite }], total: [{ $count: "cantidad" }] } },
  ];

  // la collation hace q el orden alfabetico no distinga mayusculas ni tildes (igual q en los listados)
  const [resultado] = await Producto.aggregate<{ stock: unknown[]; total: { cantidad: number }[] }>(pasos).collation(
    ORDEN_ALFABETICO,
  );

  return { stock: resultado?.stock ?? [], total: resultado?.total[0]?.cantidad ?? 0, pagina, limite };
}

// ?dias=7 -> 7. si no viene, 7. si viene mal, 400
function leerDias(valor: unknown): number {
  if (valor === undefined || valor === "") return 7;
  const dias = Number(valor);
  if (typeof valor !== "string" || !Number.isInteger(dias) || dias < 1 || dias > MAXIMO_DIAS) {
    throw new ErrorHttp(400, `Los días tienen que ser un número entero entre 1 y ${MAXIMO_DIAS}`);
  }
  return dias;
}

// los lotes q todavia tienen algo y vencen entre hoy y dentro de N dias: lo q hay q entregar primero
export async function porVencer(valorDias: unknown) {
  const dias = leerDias(valorDias);
  const hoy = hoyEnArgentina();
  const limite = new Date(hoy.getTime() + dias * UN_DIA);

  const lotes = await Lote.find({
    cantidadDisponible: { $gt: 0 },
    fechaVencimiento: { $gte: hoy, $lte: limite },
  })
    .populate("producto", "nombre categoria unidadMedida")
    .sort({ fechaVencimiento: 1 })
    .lean();

  // diasRestantes: 0 = vence hoy. lo calculo aca para q el front no tenga q saber del huso horario
  return {
    dias,
    lotes: lotes.map((lote) => ({
      ...lote,
      diasRestantes: Math.round((lote.fechaVencimiento.getTime() - hoy.getTime()) / UN_DIA),
    })),
  };
}
