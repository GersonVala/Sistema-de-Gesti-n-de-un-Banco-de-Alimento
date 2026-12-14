// el resumen del panel del coordinador, en un solo pedido
// junta numeros, reusa los services de stock (no se repite la logica de vencidos) y arma los datos de los graficos
import { Donacion } from "../models/donacion.model.js";
import { Entrega, ESTADO_ENTREGA } from "../models/entrega.model.js";
import { Lote } from "../models/lote.model.js";
import { CATEGORIA_PRODUCTO } from "../models/producto.model.js";
import { ESTADO_SOLICITUD, SolicitudRestablecimiento } from "../models/solicitud-restablecimiento.model.js";
import * as stockService from "./stock.service.js";
import { hoyEnArgentina } from "../utils/fechas.js";

// cuantas filas trae cada lista del panel (el detalle completo esta en cada pantalla)
const FILAS = 10;
const DIAS_POR_VENCER = "7";
// los graficos miran los ultimos 6 meses (el actual incluido)
const MESES = 6;
// cuantas organizaciones muestra el grafico de las q mas recibieron
const ORGANIZACIONES = 5;

// los meses del grafico como "AAAA-MM", del mas viejo al actual, y desde/hasta q fechas cubren
// (las fechas son de calendario, guardadas a las 00:00 UTC: por eso todo en UTC)
function ultimosMeses(hoy: Date) {
  const anio = hoy.getUTCFullYear();
  const mes = hoy.getUTCMonth();
  const meses = Array.from({ length: MESES }, (_, i) =>
    new Date(Date.UTC(anio, mes - (MESES - 1) + i, 1)).toISOString().slice(0, 7),
  );
  return {
    meses,
    desde: new Date(Date.UTC(anio, mes - (MESES - 1), 1)),
    // el 1 del mes q viene: lo q es de ahi en adelante no entra
    hasta: new Date(Date.UTC(anio, mes + 1, 1)),
  };
}

// cuantos documentos hay por mes ("AAAA-MM" -> cantidad), contando por el campo de fecha q se pase
function porMesDe(campo: string) {
  return [{ $group: { _id: { $dateToString: { format: "%Y-%m", date: "$" + campo } }, cantidad: { $sum: 1 } } }];
}

export async function resumen() {
  const hoy = hoyEnArgentina();
  // el 1 del mes actual en Argentina ("2026-12-10" -> "2026-12-01")
  const primeroDelMes = new Date(`${hoy.toISOString().slice(0, 7)}-01T00:00:00.000Z`);
  const pendientes = { estado: ESTADO_ENTREGA.PENDIENTE };
  const { meses, desde, hasta } = ultimosMeses(hoy);
  // solo las entregas q se hicieron: las pendientes todavia no salieron y las canceladas no salieron nunca
  const entregadas = { estado: ESTADO_ENTREGA.ENTREGADA, fecha: { $gte: desde, $lt: hasta } };

  // todo en paralelo: son consultas independientes (aca no hay transaccion q lo impida)
  const [
    productosConStock,
    donacionesDelMes,
    entregasPendientes,
    solicitudesPendientes,
    proximasEntregas,
    porVencer,
    donacionesPorMes,
    entregasPorMes,
    organizacionesConMasEntregas,
    categorias,
    stock,
  ] = await Promise.all([
      // productos distintos con algo para entregar (lo vencido no cuenta)
      Lote.distinct("producto", { cantidadDisponible: { $gt: 0 }, fechaVencimiento: { $gte: hoy } }).then((ids) => ids.length),
      Donacion.countDocuments({ fechaIngreso: { $gte: primeroDelMes } }),
      Entrega.countDocuments(pendientes),
      SolicitudRestablecimiento.countDocuments({ estado: ESTADO_SOLICITUD.PENDIENTE }),
      // las pendientes por fecha: las atrasadas (fecha pasada) quedan primero, q es lo mas urgente
      Entrega.find(pendientes, { items: 0 }).sort({ fecha: 1, _id: 1 }).limit(FILAS).populate("organizacion", "nombre"),
      stockService.porVencer(DIAS_POR_VENCER),
      Donacion.aggregate<{ _id: string; cantidad: number }>([
        { $match: { fechaIngreso: { $gte: desde, $lt: hasta } } },
        ...porMesDe("fechaIngreso"),
      ]),
      Entrega.aggregate<{ _id: string; cantidad: number }>([{ $match: entregadas }, ...porMesDe("fecha")]),
      // las q mas recibieron: se cuenta en la base, y recien despues se busca el nombre
      Entrega.aggregate<{ nombre: string; entregas: number }>([
        { $match: entregadas },
        { $group: { _id: "$organizacion", entregas: { $sum: 1 } } },
        { $lookup: { from: "organizaciones", localField: "_id", foreignField: "_id", as: "organizacion" } },
        { $unwind: "$organizacion" },
        { $project: { _id: 0, nombre: "$organizacion.nombre", entregas: 1 } },
        // empatadas: por nombre, asi el orden no cambia de un pedido a otro
        { $sort: { entregas: -1, nombre: 1 } },
        { $limit: ORGANIZACIONES },
      ]),
      // productos distintos con algo para entregar, agrupados por su categoria
      Lote.aggregate<{ _id: string; productos: number }>([
        { $match: { cantidadDisponible: { $gt: 0 }, fechaVencimiento: { $gte: hoy } } },
        { $group: { _id: "$producto" } },
        { $lookup: { from: "productos", localField: "_id", foreignField: "_id", as: "producto" } },
        { $unwind: "$producto" },
        { $group: { _id: "$producto.categoria", productos: { $sum: 1 } } },
      ]),
      // el stock disponible: la primera pagina del listado de stock (mismo calculo: lo vencido no cuenta como disponible)
      stockService.listar({}, { pagina: 1, limite: FILAS, salto: 0 }),
    ]);

  // de "lo q hay" a "un valor por cada mes / categoria": los q no aparecen van en 0
  // (un grafico q saltea los meses vacios mentiria sobre el ritmo)
  const cuenta = (filas: { _id: string; cantidad: number }[]) => new Map(filas.map((f) => [f._id, f.cantidad]));
  const donaciones = cuenta(donacionesPorMes);
  const entregas = cuenta(entregasPorMes);
  const productosDe = new Map(categorias.map((c) => [c._id, c.productos]));

  return {
    productosConStock,
    donacionesDelMes,
    entregasPendientes,
    solicitudesPendientes,
    proximasEntregas,
    lotesPorVencer: porVencer.lotes,
    porMes: meses.map((mes) => ({ mes, donaciones: donaciones.get(mes) ?? 0, entregas: entregas.get(mes) ?? 0 })),
    organizacionesConMasEntregas,
    productosPorCategoria: Object.values(CATEGORIA_PRODUCTO).map((categoria) => ({
      categoria,
      productos: productosDe.get(categoria) ?? 0,
    })),
    stock: { productos: stock.stock, total: stock.total },
  };
}
