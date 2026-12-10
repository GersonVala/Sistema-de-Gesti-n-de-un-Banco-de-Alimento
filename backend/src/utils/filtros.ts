// lee un filtro del query string q tiene q ser uno de una lista (ej ?tipo=EMPRESA o ?categoria=LACTEOS)
// si no vino, devuelve undefined (no se filtra). si vino algo q no esta en la lista, 400
import { ErrorHttp } from "./error-http.js";

export function filtroDeLista<T extends string>(
  valor: unknown,
  opciones: readonly T[],
  // el mensaje depende del campo ("El tipo X no existe", "La categoría X no existe")
  mensajeNoExiste: (valor: string) => string,
): T | undefined {
  if (valor === undefined || valor === "") return undefined;
  if (typeof valor !== "string" || !opciones.includes(valor as T)) {
    throw new ErrorHttp(400, mensajeNoExiste(String(valor)));
  }
  return valor as T;
}
