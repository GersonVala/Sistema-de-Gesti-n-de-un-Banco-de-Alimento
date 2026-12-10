// donde se guarda el token del login: localStorage (como en el apunte, "razonable para el proyecto integrador")
// localStorage sobrevive a recargar la pagina y a cerrar el navegador, hasta q se borre
//
// esta en su propio archivo y no en auth.ts xq api.ts lo necesita, y auth.ts usa api.ts:
// si estuviera en auth.ts, api.ts y auth.ts se importarian uno al otro (importacion circular)

// la "clave" con la q se guarda. una constante para no escribir el texto en 3 lugares
const CLAVE_TOKEN = "token";

export function guardarToken(token: string): void {
  localStorage.setItem(CLAVE_TOKEN, token);
}

// devuelve null si no hay (nunca hizo login, o ya se borro)
export function obtenerToken(): string | null {
  return localStorage.getItem(CLAVE_TOKEN);
}

export function borrarToken(): void {
  localStorage.removeItem(CLAVE_TOKEN);
}
