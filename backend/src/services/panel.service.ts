// el resumen del panel del coordinador, en un solo pedido
// no calcula nada nuevo: junta numeros y reusa los services de stock (no se repite la logica de vencidos)
import { Donacion } from "../models/donacion.model.js";
import { Entrega, ESTADO_ENTREGA } from "../models/entrega.model.js";
import { Lote } from "../models/lote.model.js";
import { ESTADO_SOLICITUD, SolicitudRestablecimiento } from "../models/solicitud-restablecimiento.model.js";
import * as stockService from "./stock.service.js";
import { hoyEnArgentina } from "../utils/fechas.js";

// cuantas filas trae cada tabla del panel (el detalle completo esta en cada pantalla)
const FILAS = 10;
const DIAS_POR_VENCER = "7";

export async function resumen() {
  const hoy = hoyEnArgentina();
  // el 1 del mes actual en Argentina ("2026-12-10" -> "2026-12-01")
  const primeroDelMes = new Date(`${hoy.toISOString().slice(0, 7)}-01T00:00:00.000Z`);
  const pendientes = { estado: ESTADO_ENTREGA.PENDIENTE };

  // todo en paralelo: son consultas independientes (aca no hay transaccion q lo impida)
  const [productosConStock, donacionesDelMes, entregasPendientes, solicitudesPendientes, proximasEntregas, porVencer, stock] =
    await Promise.all([
      // productos distintos con algo para entregar (lo vencido no cuenta)
      Lote.distinct("producto", { cantidadDisponible: { $gt: 0 }, fechaVencimiento: { $gte: hoy } }).then((ids) => ids.length),
      Donacion.countDocuments({ fechaIngreso: { $gte: primeroDelMes } }),
      Entrega.countDocuments(pendientes),
      SolicitudRestablecimiento.countDocuments({ estado: ESTADO_SOLICITUD.PENDIENTE }),
      // las pendientes por fecha: las atrasadas (fecha pasada) quedan primero, q es lo mas urgente
      Entrega.find(pendientes, { items: 0 }).sort({ fecha: 1, _id: 1 }).limit(FILAS).populate("organizacion", "nombre"),
      stockService.porVencer(DIAS_POR_VENCER),
      stockService.listar({}, { pagina: 1, limite: FILAS, salto: 0 }),
    ]);

  return {
    productosConStock,
    donacionesDelMes,
    entregasPendientes,
    solicitudesPendientes,
    proximasEntregas,
    lotesPorVencer: porVencer.lotes,
    stock: stock.stock,
  };
}
