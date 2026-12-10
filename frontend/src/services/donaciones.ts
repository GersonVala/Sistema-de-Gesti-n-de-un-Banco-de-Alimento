// todo lo de donaciones contra el back
// una donacion = quien dono y cuando + sus lotes (q producto, cuanto y cuando vence)
import { api } from "./api";
import type { Donante } from "./donantes";
import type { Producto } from "./productos";

// asi viene cada donacion en el listado: con un RESUMEN de los lotes (los lotes enteros estan en el detalle)
export interface ResumenDonacion {
  _id: string;
  donante: Donante;
  fechaIngreso: string;
  cantidadLotes: number;
  proximoVencimiento: string | null;
}

// un lote con su producto. cantidad = lo donado, cantidadDisponible = lo q queda despues de las entregas
export interface LoteDonacion {
  _id: string;
  producto: Producto;
  cantidad: number;
  cantidadDisponible: number;
  fechaVencimiento: string;
}

export interface DetalleDonacion {
  _id: string;
  donante: Donante;
  fechaIngreso: string;
  lotes: LoteDonacion[];
}

export interface FiltrosDonaciones {
  pagina: number;
  limite: number;
  donante?: string;
  // fechas como las espera el back: AAAA-MM-DD
  desde?: string;
  hasta?: string;
}

export interface PaginaDonaciones {
  donaciones: ResumenDonacion[];
  total: number;
  pagina: number;
  limite: number;
}

// lo q se manda para registrar: ids y fechas AAAA-MM-DD
export interface DatosLote {
  producto: string;
  cantidad: number;
  fechaVencimiento: string;
}

export interface DatosDonacion {
  donante: string;
  fechaIngreso: string;
  lotes: DatosLote[];
}

// GET /donaciones?pagina=1&limite=10&donante=<id>&desde=2026-11-01&hasta=2026-11-30
export async function listarDonaciones(filtros: FiltrosDonaciones): Promise<PaginaDonaciones> {
  const { data } = await api.get<PaginaDonaciones>("/donaciones", { params: filtros });
  return data;
}

export async function obtenerDonacion(id: string): Promise<DetalleDonacion> {
  const { data } = await api.get<{ donacion: DetalleDonacion }>(`/donaciones/${id}`);
  return data.donacion;
}

// la donacion y todos sus lotes van en un solo pedido (el back los guarda juntos en una transaccion)
export async function registrarDonacion(datos: DatosDonacion): Promise<DetalleDonacion> {
  const { data } = await api.post<{ donacion: DetalleDonacion }>("/donaciones", datos);
  return data.donacion;
}
