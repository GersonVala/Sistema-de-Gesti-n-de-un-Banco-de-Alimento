// todo lo de donantes contra el back. la pantalla no sabe de axios ni de urls
import { api } from "./api";

// mismo patron q en el back: objeto con los valores + tipo sacado del objeto
export const TIPO_DONANTE = {
  EMPRESA: "EMPRESA",
  PARTICULAR: "PARTICULAR",
} as const;

export type TipoDonante = (typeof TIPO_DONANTE)[keyof typeof TIPO_DONANTE];

// como se muestra cada tipo. Record<TipoDonante, string> obliga a tener un texto para CADA tipo
export const TEXTO_TIPO_DONANTE: Record<TipoDonante, string> = {
  EMPRESA: "Empresa",
  PARTICULAR: "Particular",
};

// las opciones para los Select de tipo (el del filtro y el del formulario), armadas desde los textos
export const OPCIONES_TIPO_DONANTE = Object.values(TIPO_DONANTE).map((tipo) => ({
  value: tipo,
  label: TEXTO_TIPO_DONANTE[tipo],
}));

// lo q se carga en el formulario (y se manda al back al crear o editar)
export interface DatosDonante {
  nombre: string;
  tipo: TipoDonante;
  email?: string;
  telefono?: string;
}

// como viene un donante desde la api: sus datos + el _id q le pone mongo
export interface Donante extends DatosDonante {
  _id: string;
}

// lo q se le pide al listado: q pagina y, si hay, los filtros
export interface FiltrosDonantes {
  pagina: number;
  limite: number;
  tipo?: TipoDonante;
  busqueda?: string;
}

// lo q devuelve el listado: una pagina de donantes + el total (para saber cuantas paginas hay)
export interface PaginaDonantes {
  donantes: Donante[];
  total: number;
  pagina: number;
  limite: number;
}

// GET /donantes?pagina=1&limite=10&tipo=EMPRESA&busqueda=super
// params = axios arma el query string solo (y los q son undefined no los manda)
export async function listarDonantes(filtros: FiltrosDonantes): Promise<PaginaDonantes> {
  const { data } = await api.get<PaginaDonantes>("/donantes", { params: filtros });
  return data;
}

export async function crearDonante(datos: DatosDonante): Promise<Donante> {
  const { data } = await api.post<{ donante: Donante }>("/donantes", datos);
  return data.donante;
}

export async function actualizarDonante(id: string, datos: DatosDonante): Promise<Donante> {
  const { data } = await api.put<{ donante: Donante }>(`/donantes/${id}`, datos);
  return data.donante;
}

export async function eliminarDonante(id: string): Promise<void> {
  await api.delete(`/donantes/${id}`);
}
