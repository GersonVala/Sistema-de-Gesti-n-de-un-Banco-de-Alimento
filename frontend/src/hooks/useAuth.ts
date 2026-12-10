// el hook para leer el contexto de auth desde cualquier componente:
//   const { usuario, ingresar, salir } = useAuth();
import { useContext } from "react";
import { AuthContext, type ValorAuth } from "../context/AuthContext";

export function useAuth(): ValorAuth {
  const valor = useContext(AuthContext);
  // si es null, el componente esta fuera del AuthProvider: es un error de programacion, aviso claro
  if (!valor) {
    throw new Error("useAuth tiene que usarse adentro de <AuthProvider>");
  }
  return valor;
}
