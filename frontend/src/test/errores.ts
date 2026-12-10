// errores de axios de mentira para los tests (como los q llegan cuando el back responde con un codigo de error)
import { AxiosError, type AxiosResponse } from "axios";

// el back respondio con un status y un cuerpo (ej 401 { error: "Credenciales inválidas" })
export function errorDelBack(status: number, data: unknown): AxiosError {
  return new AxiosError("error", "ERR_BAD_REQUEST", undefined, undefined, { status, data } as AxiosResponse);
}

// el pedido ni llego: back apagado o sin internet
export function errorDeConexion(): AxiosError {
  return new AxiosError("Network Error", "ERR_NETWORK");
}
