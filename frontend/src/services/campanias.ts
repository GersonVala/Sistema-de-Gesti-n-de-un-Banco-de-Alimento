// todo lo de campañas de recoleccion contra el back
// el voluntario recibe SOLO las campañas donde esta asignado (lo decide el back con su token)
import { api } from "./api";
import { diasHasta } from "../utils/fechas";

// el estado de la campaña NO se guarda en la base, se calcula con las fechas
// asi nunca queda desactualizado (no hay q acordarse de cambiarlo a mano)
export const ESTADO_CAMPANIA = {
  PROXIMA: "PROXIMA",
  EN_CURSO: "EN_CURSO",
  FINALIZADA: "FINALIZADA",
} as const;

export type EstadoCampania = (typeof ESTADO_CAMPANIA)[keyof typeof ESTADO_CAMPANIA];

// Record obliga a tener un texto para CADA estado: si se agrega uno, TS avisa
export const TEXTO_ESTADO_CAMPANIA: Record<EstadoCampania, string> = {
  PROXIMA: "Próxima",
  EN_CURSO: "En curso",
  FINALIZADA: "Finalizada",
};

export const OPCIONES_ESTADO_CAMPANIA = Object.values(ESTADO_CAMPANIA).map((e) => ({ value: e, label: TEXTO_ESTADO_CAMPANIA[e] }));

// los voluntarios vienen con nombre y email (el back nunca manda la contraseña)
export interface Voluntario {
  _id: string;
  nombre: string;
  email: string;
}

export interface Campania {
  _id: string;
  nombre: string;
  descripcion?: string;
  lugar: string;
  fechaInicio: string;
  fechaFin: string;
  voluntarios: Voluntario[];
  // cuantas donaciones se recibieron en la campaña (viene en el listado)
  cantidadDonaciones?: number;
}

// lo q se manda para crear o editar: fechas AAAA-MM-DD y los ids de los voluntarios
export interface DatosCampania {
  nombre: string;
  descripcion?: string;
  lugar: string;
  fechaInicio: string;
  fechaFin: string;
  voluntarios: string[];
}

export interface FiltrosCampanias {
  pagina: number;
  limite: number;
  estado?: EstadoCampania;
  busqueda?: string;
  // AAAA-MM-DD: solo las activas ese dia (para elegir la campaña al registrar una donacion)
  fecha?: string;
}

export interface PaginaCampanias {
  campanias: Campania[];
  total: number;
  pagina: number;
  limite: number;
}

// si ya termino es finalizada, si todavia no empezo es proxima, sino esta en curso (igual q el filtro del back)
export function estadoCampania(campania: Campania): EstadoCampania {
  if (diasHasta(campania.fechaFin) < 0) return ESTADO_CAMPANIA.FINALIZADA;
  if (diasHasta(campania.fechaInicio) > 0) return ESTADO_CAMPANIA.PROXIMA;
  return ESTADO_CAMPANIA.EN_CURSO;
}

export async function listarCampanias(filtros: FiltrosCampanias): Promise<PaginaCampanias> {
  const { data } = await api.get<PaginaCampanias>("/campanias", { params: filtros });
  return data;
}

export async function crearCampania(datos: DatosCampania): Promise<Campania> {
  const { data } = await api.post<{ campania: Campania }>("/campanias", datos);
  return data.campania;
}

// PUT = reemplaza entera
export async function actualizarCampania(id: string, datos: DatosCampania): Promise<Campania> {
  const { data } = await api.put<{ campania: Campania }>(`/campanias/${id}`, datos);
  return data.campania;
}

export async function eliminarCampania(id: string): Promise<void> {
  await api.delete(`/campanias/${id}`);
}

// para el buscador de voluntarios del formulario (solo el coordinador)
export async function listarVoluntarios(texto: string): Promise<Voluntario[]> {
  const { data } = await api.get<{ voluntarios: Voluntario[] }>("/usuarios/voluntarios", {
    params: { limite: 20, ...(texto ? { busqueda: texto } : {}) },
  });
  return data.voluntarios;
}
