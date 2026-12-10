// todo lo de autenticacion contra el back: ingresar, crear cuenta, recuperar contraseña y quien soy
// las pantallas no saben de axios ni de urls: llaman a estas funciones
import axios from "axios";
import { api } from "./api";
import { borrarToken, guardarToken } from "./token";

// los roles, igual q en el back (mismo patron: objeto con los valores + tipo sacado del objeto)
export const ROL = {
  COORDINADOR: "COORDINADOR",
  VOLUNTARIO: "VOLUNTARIO",
} as const;

export type Rol = (typeof ROL)[keyof typeof ROL];

// como se muestra cada rol en pantalla. Record<Rol, string> obliga a tener un texto para CADA rol
// (si mañana se agrega un rol y me olvido de ponerlo aca, TS no compila)
export const TEXTO_ROL: Record<Rol, string> = {
  COORDINADOR: "Coordinador",
  VOLUNTARIO: "Voluntario",
};

// como viene un usuario desde el back (nunca trae la contraseña)
export interface Usuario {
  _id: string;
  nombre: string;
  email: string;
  rol: Rol;
}

// lo q completa la persona en el login
export interface DatosLogin {
  email: string;
  password: string;
}

// lo q se manda para crear una cuenta. el rol NO va: el back siempre crea VOLUNTARIO
// (si el front pudiera elegir el rol, cualquiera se registraria como coordinador)
export interface DatosRegistro {
  nombre: string;
  email: string;
  password: string;
}

// POST /auth/login: si sale bien guarda el token (desde ahi api.ts lo manda en cada pedido)
// <{ token: string; usuario: Usuario }> le dice a TS q forma tiene la respuesta
export async function iniciarSesion(datos: DatosLogin): Promise<Usuario> {
  const { data } = await api.post<{ token: string; usuario: Usuario }>("/auth/login", datos);
  guardarToken(data.token);
  return data.usuario;
}

// POST /auth/registro: crea la cuenta (no inicia sesion: despues la persona ingresa con sus datos)
export async function registrarUsuario(datos: DatosRegistro): Promise<Usuario> {
  const { data } = await api.post<{ usuario: Usuario }>("/auth/registro", datos);
  return data.usuario;
}

// POST /auth/recuperar: devuelve el mensaje del back (el mismo exista o no el email)
export async function solicitarRestablecimiento(email: string): Promise<string> {
  const { data } = await api.post<{ mensaje: string }>("/auth/recuperar", { email });
  return data.mensaje;
}

// GET /auth/yo: quien es el dueño del token guardado (se usa al recargar la pagina)
export async function obtenerUsuarioActual(): Promise<Usuario> {
  const { data } = await api.get<{ usuario: Usuario }>("/auth/yo");
  return data.usuario;
}

// con JWT el back no guarda sesiones: cerrar sesion es borrar el token de este navegador
export function cerrarSesion(): void {
  borrarToken();
}

// convierte cualquier error de una llamada en un texto para mostrar en pantalla
// el back siempre responde { error: "..." } (el middleware de errores), a veces con "detalles"
export function mensajeDeError(error: unknown): string {
  if (axios.isAxiosError(error)) {
    // sin response = el pedido ni llego (back apagado, sin internet)
    if (!error.response) {
      return "No se pudo conectar con el servidor. Revisá tu conexión o probá de nuevo en un rato.";
    }
    const data: unknown = error.response.data;
    if (typeof data === "object" && data !== null) {
      // si hay detalles (un mensaje por campo), son mas utiles q el mensaje general
      if ("detalles" in data && Array.isArray(data.detalles) && data.detalles.length > 0) {
        return data.detalles.join(". ");
      }
      if ("error" in data && typeof data.error === "string") {
        return data.error;
      }
    }
  }
  return "Ocurrió un error inesperado. Probá de nuevo.";
}
