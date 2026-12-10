// todo lo de entregas contra el back
// una entrega = a q organizacion, q dia, en q estado y q se lleva (cuanto de cada lote)
import { api } from "./api";
import type { Organizacion } from "./organizaciones";
import type { Producto } from "./productos";

// los estados viven aca xq son de la entrega (el panel los importa de este archivo)
export const ESTADO_ENTREGA = {
  PENDIENTE: "PENDIENTE",
  ENTREGADA: "ENTREGADA",
  CANCELADA: "CANCELADA",
} as const;

export type EstadoEntrega = (typeof ESTADO_ENTREGA)[keyof typeof ESTADO_ENTREGA];

// Record obliga a tener un texto para CADA estado: si se agrega uno, TS avisa
export const TEXTO_ESTADO_ENTREGA: Record<EstadoEntrega, string> = {
  PENDIENTE: "Pendiente",
  ENTREGADA: "Entregada",
  CANCELADA: "Cancelada",
};

export const OPCIONES_ESTADO_ENTREGA = Object.values(ESTADO_ENTREGA).map((e) => ({ value: e, label: TEXTO_ESTADO_ENTREGA[e] }));

// asi viene cada entrega en el listado: con cuantos productos lleva (los items estan en el detalle)
export interface ResumenEntrega {
  _id: string;
  organizacion: Organizacion;
  fecha: string;
  estado: EstadoEntrega;
  cantidadProductos: number;
}

// cuanto se saca de un lote (el back elige los lotes: primero el q vence antes)
export interface ItemEntrega {
  lote: { _id: string; fechaVencimiento: string; producto: Producto };
  cantidad: number;
}

export interface DetalleEntrega extends Omit<ResumenEntrega, "cantidadProductos"> {
  items: ItemEntrega[];
}

export interface FiltrosEntregas {
  pagina: number;
  limite: number;
  organizacion?: string;
  estado?: EstadoEntrega;
  desde?: string;
  hasta?: string;
}

export interface PaginaEntregas {
  entregas: ResumenEntrega[];
  total: number;
  pagina: number;
  limite: number;
}

// lo q se manda para armarla: PRODUCTOS y cuanto (no lotes)
export interface DatosEntrega {
  organizacion: string;
  fecha: string;
  items: { producto: string; cantidad: number }[];
}

export async function listarEntregas(filtros: FiltrosEntregas): Promise<PaginaEntregas> {
  const { data } = await api.get<PaginaEntregas>("/entregas", { params: filtros });
  return data;
}

export async function obtenerEntrega(id: string): Promise<DetalleEntrega> {
  const { data } = await api.get<{ entrega: DetalleEntrega }>(`/entregas/${id}`);
  return data.entrega;
}

// el back reserva el stock al crearla (lo descuenta de los lotes)
export async function crearEntrega(datos: DatosEntrega): Promise<DetalleEntrega> {
  const { data } = await api.post<{ entrega: DetalleEntrega }>("/entregas", datos);
  return data.entrega;
}

// solo PENDIENTE -> ENTREGADA o CANCELADA (cancelar le devuelve el stock a los lotes)
export async function cambiarEstadoEntrega(id: string, estado: "ENTREGADA" | "CANCELADA"): Promise<DetalleEntrega> {
  const { data } = await api.patch<{ entrega: DetalleEntrega }>(`/entregas/${id}/estado`, { estado });
  return data.entrega;
}
