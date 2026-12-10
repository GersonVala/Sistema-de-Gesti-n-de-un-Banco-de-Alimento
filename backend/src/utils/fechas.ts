import { ErrorHttp } from "./error-http.js";

// el dia de hoy en Argentina, a las 00:00 UTC (asi se guardan todas las fechas "de calendario": ingreso, vencimiento)
// no uso new Date() pelado xq el servidor puede estar en otro huso horario: a las 22 hs de aca, en UTC ya es mañana
// "en-CA" es solo un truco para q el formato salga como AAAA-MM-DD
export function hoyEnArgentina(): Date {
  const dia = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Argentina/Buenos_Aires" }).format(new Date());
  return new Date(`${dia}T00:00:00.000Z`);
}

// lee una fecha de calendario q viene en la url (ej ?desde=2026-11-01) y la devuelve a las 00:00 UTC
// undefined si no vino. si vino mal escrita, 400 con un mensaje q dice como escribirla
// el control de "vuelve igual" frena fechas q no existen: new Date("2026-02-30") JS la corre al 2 de marzo
export function fechaDeCalendario(valor: unknown, nombre: string): Date | undefined {
  if (valor === undefined || valor === "") return undefined;
  const fecha = typeof valor === "string" && /^\d{4}-\d{2}-\d{2}$/.test(valor) ? new Date(`${valor}T00:00:00.000Z`) : null;
  if (!fecha || Number.isNaN(fecha.getTime()) || fecha.toISOString().slice(0, 10) !== valor) {
    throw new ErrorHttp(400, `La fecha ${nombre} no es válida (usá el formato AAAA-MM-DD)`);
  }
  return fecha;
}
