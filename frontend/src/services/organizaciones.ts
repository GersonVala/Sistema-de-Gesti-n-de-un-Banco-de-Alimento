// todo lo de organizaciones contra el back (mismo patron q services/donantes.ts)
import { api } from "./api";

// lo q se carga en el formulario (y se manda al back al crear o editar)
export interface DatosOrganizacion {
  nombre: string;
  direccion: string;
  telefono?: string;
  personasAsistidas: number;
}

// como viene una organizacion desde la api: sus datos + el _id de mongo
export interface Organizacion extends DatosOrganizacion {
  _id: string;
}

export interface FiltrosOrganizaciones {
  pagina: number;
  limite: number;
  busqueda?: string;
}

export interface PaginaOrganizaciones {
  organizaciones: Organizacion[];
  total: number;
  pagina: number;
  limite: number;
}

// GET /organizaciones?pagina=1&limite=10&busqueda=comedor
export async function listarOrganizaciones(filtros: FiltrosOrganizaciones): Promise<PaginaOrganizaciones> {
  const { data } = await api.get<PaginaOrganizaciones>("/organizaciones", { params: filtros });
  return data;
}

export async function crearOrganizacion(datos: DatosOrganizacion): Promise<Organizacion> {
  const { data } = await api.post<{ organizacion: Organizacion }>("/organizaciones", datos);
  return data.organizacion;
}

export async function actualizarOrganizacion(id: string, datos: DatosOrganizacion): Promise<Organizacion> {
  const { data } = await api.put<{ organizacion: Organizacion }>(`/organizaciones/${id}`, datos);
  return data.organizacion;
}

export async function eliminarOrganizacion(id: string): Promise<void> {
  await api.delete(`/organizaciones/${id}`);
}
