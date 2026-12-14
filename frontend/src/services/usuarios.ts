// la gestion de usuarios contra el back (solo el coordinador): listar, dar de alta y editar nombre, email y rol
// la contraseña solo va en el alta: despues se cambia con las solicitudes de restablecimiento
import { api } from "./api";
import { ROL, TEXTO_ROL, type Rol, type Usuario } from "./auth";

export interface FiltrosUsuarios {
  pagina: number;
  limite: number;
  busqueda?: string;
  rol?: Rol;
}

export interface PaginaUsuarios {
  usuarios: Usuario[];
  total: number;
  pagina: number;
  limite: number;
}

export interface DatosEdicionUsuario {
  nombre: string;
  email: string;
  rol: Rol;
}

export interface DatosAltaUsuario extends DatosEdicionUsuario {
  password: string;
}

// las opciones del rol para el formulario (salen de ROL: si se agrega un rol, aparece solo)
export const OPCIONES_ROL = Object.values(ROL).map((rol) => ({ value: rol, label: TEXTO_ROL[rol] }));

export async function listarUsuarios(filtros: FiltrosUsuarios): Promise<PaginaUsuarios> {
  const { data } = await api.get<PaginaUsuarios>("/usuarios", { params: filtros });
  return data;
}

export async function crearUsuario(datos: DatosAltaUsuario): Promise<Usuario> {
  const { data } = await api.post<{ usuario: Usuario }>("/usuarios", datos);
  return data.usuario;
}

export async function actualizarUsuario(id: string, datos: DatosEdicionUsuario): Promise<Usuario> {
  const { data } = await api.put<{ usuario: Usuario }>(`/usuarios/${id}`, datos);
  return data.usuario;
}
