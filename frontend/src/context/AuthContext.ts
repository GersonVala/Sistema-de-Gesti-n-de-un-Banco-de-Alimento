// el "contexto" de auth: una caja q comparte quien esta logueado con TODA la app
// sin esto habria q pasar el usuario de componente en componente por props (prop drilling)
// aca solo se crea la caja y su forma. la llena AuthProvider y se lee con el hook useAuth
import { createContext } from "react";
import type { DatosLogin, Usuario } from "../services/auth";

// lo q hay adentro de la caja
export interface ValorAuth {
  // null = nadie logueado
  usuario: Usuario | null;
  // true mientras pregunta al back quien es el dueño del token guardado (al recargar la pagina)
  cargando: boolean;
  ingresar: (datos: DatosLogin) => Promise<Usuario>;
  salir: () => void;
}

// arranca en null: si alguien usa el contexto fuera del AuthProvider, useAuth lo detecta y avisa
export const AuthContext = createContext<ValorAuth | null>(null);
