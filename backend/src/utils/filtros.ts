// lee un filtro del query string q tiene q ser uno de una lista (ej ?tipo=EMPRESA o ?categoria=LACTEOS)
// si no vino, devuelve undefined (no se filtra). si vino algo q no esta en la lista, 400
import { Types } from "mongoose";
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

// lee un filtro q es el id de otro documento (ej ?donante=<id>). undefined si no vino, 400 si no es un id
// la agregacion no convierte tipos como find(): por eso devuelvo el ObjectId ya armado
export function filtroDeId(valor: unknown, mensajeNoValido: string): Types.ObjectId | undefined {
  if (valor === undefined || valor === "") return undefined;
  if (typeof valor !== "string" || !Types.ObjectId.isValid(valor)) throw new ErrorHttp(400, mensajeNoValido);
  return new Types.ObjectId(valor);
}
