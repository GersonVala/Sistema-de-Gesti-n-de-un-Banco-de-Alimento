// las solicitudes de "olvide mi contraseña" contra el back (solo el coordinador)
import { api } from "./api";

export const ESTADO_SOLICITUD = {
  PENDIENTE: "PENDIENTE",
  RESUELTA: "RESUELTA",
} as const;

export type EstadoSolicitud = (typeof ESTADO_SOLICITUD)[keyof typeof ESTADO_SOLICITUD];

// para el filtro se usa el plural: "Pendientes", "Resueltas"
export const OPCIONES_ESTADO_SOLICITUD = [
  { value: ESTADO_SOLICITUD.PENDIENTE, label: "Pendientes" },
  { value: ESTADO_SOLICITUD.RESUELTA, label: "Resueltas" },
];

export interface Solicitud {
  _id: string;
  // null si el usuario se borro despues de pedirla
  usuario: { _id: string; nombre: string; email: string } | null;
  estado: EstadoSolicitud;
  // cuando la pidio (un momento, con hora)
  createdAt: string;
}

export interface FiltrosSolicitudes {
  pagina: number;
  limite: number;
  estado?: EstadoSolicitud;
}

export interface PaginaSolicitudes {
  solicitudes: Solicitud[];
  total: number;
  pagina: number;
  limite: number;
}

export async function listarSolicitudes(filtros: FiltrosSolicitudes): Promise<PaginaSolicitudes> {
  const { data } = await api.get<PaginaSolicitudes>("/solicitudes", { params: filtros });
  return data;
}

// le asigna la contraseña nueva al usuario y la solicitud queda resuelta
export async function resolverSolicitud(id: string, password: string): Promise<Solicitud> {
  const { data } = await api.post<{ solicitud: Solicitud }>(`/solicitudes/${id}/resolver`, { password });
  return data.solicitud;
}
