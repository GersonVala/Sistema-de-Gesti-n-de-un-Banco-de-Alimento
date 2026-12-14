// la logica de donaciones: una donacion (quien y cuando) + sus lotes (q producto, cuanto y cuando vence)
// se registran juntos en una TRANSACCION: o se guarda todo, o no se guarda nada
import mongoose, { Types, type PipelineStage } from "mongoose";
import { Campania } from "../models/campania.model.js";
import { Donacion, type IDonacion } from "../models/donacion.model.js";
import { Donante } from "../models/donante.model.js";
import { Lote } from "../models/lote.model.js";
import { Producto, UNIDAD_MEDIDA } from "../models/producto.model.js";
import { ErrorHttp } from "../utils/error-http.js";
import { formatearFecha, rangoDeFechas } from "../utils/fechas.js";
import { filtroDeId } from "../utils/filtros.js";
import type { Paginacion } from "../utils/paginacion.js";
import { erroresDeValidacion as erroresDe } from "../utils/validacion.js";
import type { DatosToken } from "./auth.service.js";
import { visiblesPara } from "./campania.service.js";

export interface FiltrosDonaciones {
  donante?: unknown;
  campania?: unknown;
  desde?: unknown;
  hasta?: unknown;
}

export interface DatosLote {
  producto?: unknown;
  cantidad?: unknown;
  fechaVencimiento?: unknown;
}

export interface DatosDonacion {
  donante?: unknown;
  fechaIngreso?: unknown;
  campania?: unknown;
  lotes?: DatosLote[];
}

// la campaña es opcional. si vino: tiene q existir, el voluntario tiene q estar asignado
// (igual q al listar, una ajena es como si no existiera) y la donacion tiene q entrar en los dias de la colecta
async function problemasDeCampania(donacion: IDonacion, usuario: DatosToken): Promise<string[]> {
  const campania = await Campania.findOne({ _id: donacion.campania, ...visiblesPara(usuario) });
  if (!campania) return ["No existe la campaña elegida"];
  const { fechaIngreso } = donacion;
  if (fechaIngreso && (fechaIngreso < campania.fechaInicio || fechaIngreso > campania.fechaFin)) {
    return [
      `La fecha de ingreso tiene que estar dentro de la campaña (del ${formatearFecha(campania.fechaInicio)} al ${formatearFecha(campania.fechaFin)})`,
    ];
  }
  return [];
}

export async function crear(datos: DatosDonacion, usuario: DatosToken) {
  if (!Array.isArray(datos.lotes) || datos.lotes.length === 0) {
    throw new ErrorHttp(400, "La donación tiene que tener al menos un lote");
  }

  // armo los documentos SIN guardarlos: primero junto todos los problemas, despues guardo
  // asi la persona ve de una vez todo lo q tiene q corregir (y no un error por vez)
  // "" del select vacio = sin campaña
  const campania = datos.campania === "" ? undefined : datos.campania;
  const donacion = new Donacion({ donante: datos.donante, fechaIngreso: datos.fechaIngreso, campania });
  const problemas = await erroresDe(donacion);
  if (donacion.donante && !problemas.length && !(await Donante.exists({ _id: donacion.donante }))) {
    problemas.push("No existe el donante elegido");
  }
  // si el id vino mal escrito, el error ya esta en problemas (y donacion.campania queda vacio)
  if (donacion.campania) problemas.push(...(await problemasDeCampania(donacion, usuario)));

  const lotes = datos.lotes.map(
    (lote) =>
      new Lote({
        donacion: donacion._id,
        producto: lote?.producto,
        cantidad: lote?.cantidad,
        // lo disponible arranca igual a lo donado: no lo elige el cliente
        cantidadDisponible: lote?.cantidad,
        fechaVencimiento: lote?.fechaVencimiento,
      }),
  );

  // traigo de una sola consulta todos los productos q se nombran (y no uno por lote)
  const ids = lotes.map((lote) => lote.producto).filter((id): id is Types.ObjectId => id instanceof Types.ObjectId);
  const productos = new Map((await Producto.find({ _id: { $in: ids } })).map((p) => [p._id.toString(), p]));

  // for con indice (y no forEach) xq adentro hay await
  for (const [i, lote] of lotes.entries()) {
    const errores = await erroresDe(lote, ["producto", "cantidad", "fechaVencimiento"]);
    const producto = lote.producto ? productos.get(lote.producto.toString()) : undefined;

    if (lote.producto && !producto) errores.push("No existe el producto elegido");
    // 2,5 jabones no tiene sentido: si se cuenta por unidades, la cantidad va entera
    if (producto?.unidadMedida === UNIDAD_MEDIDA.UNIDAD && !Number.isInteger(lote.cantidad) && lote.cantidad > 0) {
      errores.push(`${producto.nombre} se cuenta por unidades, la cantidad tiene que ser un número entero`);
    }
    // puede vencer el mismo dia q entro, pero no antes (seria aceptar algo ya vencido)
    if (lote.fechaVencimiento && donacion.fechaIngreso && lote.fechaVencimiento < donacion.fechaIngreso) {
      errores.push("La fecha de vencimiento no puede ser anterior a la fecha de ingreso");
    }

    // "Lote 3: ..." para q se sepa cual de todos hay q corregir (contando desde 1, como lo ve la persona)
    problemas.push(...errores.map((error) => `Lote ${i + 1}: ${error}`));
  }

  if (problemas.length) throw new ErrorHttp(400, "Los datos enviados no son válidos", problemas);

  // la transaccion: si falla guardar los lotes, mongo deshace tambien la donacion
  // (sin esto quedaria una donacion "fantasma", sin ningun producto)
  await mongoose.connection.transaction(async (session) => {
    await donacion.save({ session });
    await Lote.insertMany(lotes, { session });
  });

  return obtener(donacion._id.toString());
}

// el listado: cada donacion con su donante y un RESUMEN de sus lotes (cuantos y el vencimiento mas proximo)
// es una agregacion: la base junta todo en una sola consulta. hacerlo en Node seria 1 consulta de lotes
// por cada donacion de la pagina (el problema "N+1")
export async function listar(filtros: FiltrosDonaciones, { pagina, limite, salto }: Paginacion) {
  // la agregacion no convierte los tipos como find(): el id y las fechas los paso ya convertidos
  const condiciones: Record<string, unknown> = {};

  const donante = filtroDeId(filtros.donante, "El donante elegido no es válido");
  if (donante) condiciones.donante = donante;
  const campania = filtroDeId(filtros.campania, "La campaña elegida no es válida");
  if (campania) condiciones.campania = campania;
  const fechaIngreso = rangoDeFechas(filtros.desde, filtros.hasta);
  if (fechaIngreso) condiciones.fechaIngreso = fechaIngreso;

  const pasos: PipelineStage[] = [
    { $match: condiciones },
    // la mas reciente primero. el _id desempata las del mismo dia (asi el orden no cambia entre paginas)
    { $sort: { fechaIngreso: -1, _id: -1 } },
    // pagino ANTES de buscar los lotes: asi solo se buscan los de las 10 donaciones q se muestran
    { $skip: salto },
    { $limit: limite },
    // $lookup = el "join" de mongo: trae el donante de cada donacion
    { $lookup: { from: Donante.collection.name, localField: "donante", foreignField: "_id", as: "donante" } },
    // $lookup devuelve una lista (de 1 solo donante): $unwind la convierte en el objeto
    { $unwind: "$donante" },
    // la campaña (si tiene), solo el nombre. con let + pipeline para elegir los campos
    {
      $lookup: {
        from: Campania.collection.name,
        let: { id: "$campania" },
        pipeline: [{ $match: { $expr: { $eq: ["$_id", "$$id"] } } }, { $project: { nombre: 1 } }],
        as: "campania",
      },
    },
    // preserveNullAndEmptyArrays: la donacion sin campaña no se pierde, queda sin el campo
    { $unwind: { path: "$campania", preserveNullAndEmptyArrays: true } },
    { $lookup: { from: Lote.collection.name, localField: "_id", foreignField: "donacion", as: "lotes" } },
    {
      $addFields: {
        cantidadLotes: { $size: "$lotes" },
        proximoVencimiento: { $min: "$lotes.fechaVencimiento" },
      },
    },
    // los lotes enteros no viajan en el listado (estan en el detalle, GET /:id)
    { $project: { lotes: 0 } },
  ];

  const [donaciones, total] = await Promise.all([Donacion.aggregate(pasos), Donacion.countDocuments(condiciones)]);

  return { donaciones, total, pagina, limite };
}

// la donacion con su donante y sus lotes (cada uno con su producto), los q vencen antes primero
export async function obtener(id: string) {
  const donacion = await Donacion.findById(id).populate("donante").populate("campania", "nombre lugar fechaInicio fechaFin");
  if (!donacion) throw new ErrorHttp(404, "No existe la donación");
  const lotes = await Lote.find({ donacion: donacion._id }).populate("producto").sort({ fechaVencimiento: 1 });
  return { ...donacion.toObject(), lotes };
}
