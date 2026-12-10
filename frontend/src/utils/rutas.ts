// a donde va cada persona: su pantalla de inicio y a donde volver despues de ingresar
import { ROL, type Rol } from "../services/auth";

// el panel es solo del coordinador. el voluntario arranca en donaciones (lo q mas usa)
export function rutaInicio(rol: Rol): string {
  return rol === ROL.COORDINADOR ? "/panel" : "/donaciones";
}

// RequireAuth manda al login con { desde: "/donantes" } en el state: despues de ingresar vuelvo ahi
// el state puede traer cualquier cosa (o nada), por eso es unknown y reviso q "desde" sea un texto
export function destinoAlIngresar(rol: Rol, state: unknown): string {
  const desde = (state as { desde?: unknown } | null | undefined)?.desde;
  return typeof desde === "string" ? desde : rutaInicio(rol);
}
