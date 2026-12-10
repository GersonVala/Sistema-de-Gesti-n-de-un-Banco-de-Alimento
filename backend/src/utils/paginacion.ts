// lee ?pagina= y ?limite= del query string. lo usan todos los listados paginados
// todo lo q viene en la URL llega como texto (o puede no venir), por eso recibo unknown y valido
import { ErrorHttp } from "./error-http.js";

export const LIMITE_POR_DEFECTO = 10;
// tope para q nadie pida ?limite=1000000 y traiga toda la base de una
export const LIMITE_MAXIMO = 50;

export interface Paginacion {
  pagina: number;
  limite: number;
  // cuantos registros saltear: en la pagina 3 de a 10 salteo los primeros 20
  salto: number;
}

// "3" -> 3. si no vino devuelve el valor por defecto. si vino algo q no es un entero devuelve null
function leerEntero(valor: unknown, porDefecto: number): number | null {
  if (valor === undefined || valor === "") return porDefecto;
  // /^\d+$/ = solo digitos: asi "1.5", "abc" o "-2" no pasan (Number("1.5") daria 1.5)
  if (typeof valor !== "string" || !/^\d+$/.test(valor)) return null;
  return Number(valor);
}

export function leerPaginacion(query: { pagina?: unknown; limite?: unknown }): Paginacion {
  const pagina = leerEntero(query.pagina, 1);
  if (pagina === null || pagina < 1) {
    throw new ErrorHttp(400, "La página tiene que ser un número entero mayor a 0");
  }

  const limite = leerEntero(query.limite, LIMITE_POR_DEFECTO);
  if (limite === null || limite < 1 || limite > LIMITE_MAXIMO) {
    throw new ErrorHttp(400, `El límite tiene que ser un número entero entre 1 y ${LIMITE_MAXIMO}`);
  }

  return { pagina, limite, salto: (pagina - 1) * limite };
}
