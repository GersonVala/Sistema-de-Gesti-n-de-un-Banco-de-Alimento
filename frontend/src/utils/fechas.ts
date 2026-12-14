// funciones de fechas q usan varias pantallas (panel, donaciones, entregas, campañas)
// las saco aca para no copiar lo mismo en cada archivo
//
// OJO con el huso horario: el back guarda las fechas "de calendario" (ingreso, vencimiento) a las 00:00 UTC
// en Argentina (UTC-3) eso es el dia ANTERIOR a las 21 hs. por eso aca todo se calcula en UTC
import dayjs, { type Dayjs } from "dayjs";

const UN_DIA = 1000 * 60 * 60 * 24;

// pasa la fecha ISO a formato argentino (dd/mm/aaaa), sin correrla por el huso horario del navegador
export function formatearFecha(iso: string): string {
  // 2-digit = siempre dos cifras ("05/01/2027" y no "5/1/2027")
  return new Date(iso).toLocaleDateString("es-AR", { timeZone: "UTC", day: "2-digit", month: "2-digit", year: "numeric" });
}


// el dia de hoy en Argentina a las 00:00 UTC (igual q el back, asi se pueden restar)
// "en-CA" es solo un truco para q el formato salga como AAAA-MM-DD
function hoyEnArgentina(): number {
  const dia = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Argentina/Buenos_Aires" }).format(new Date());
  return new Date(`${dia}T00:00:00.000Z`).getTime();
}

// cuantos dias faltan para una fecha: 0 = hoy, 1 = mañana, negativo = ya paso
export function diasHasta(iso: string): number {
  return Math.round((new Date(iso).getTime() - hoyEnArgentina()) / UN_DIA);
}

// cuanto falta, en palabras: "Vencido", "Vence hoy", "Vence mañana", "Vence en 5 días"
export function textoVencimiento(dias: number): string {
  if (dias < 0) return "Vencido";
  if (dias === 0) return "Vence hoy";
  if (dias === 1) return "Vence mañana";
  return `Vence en ${dias} días`;
}

// lo q devuelve un DatePicker de antd (un Dayjs) en el formato q espera el back
export function aFechaApi(fecha: Dayjs): string {
  return fecha.format("YYYY-MM-DD");
}

// al reves: una fecha de calendario del back (00:00 UTC) para mostrarla en un DatePicker (ej al editar)
// tomo solo AAAA-MM-DD: si dayjs leyera la hora UTC, en Argentina mostraria el dia anterior
export function deFechaApi(iso: string): Dayjs {
  return dayjs(iso.slice(0, 10));
}

// un MOMENTO (ej cuando se hizo un pedido), no una fecha de calendario: va con la hora de Argentina
// ej "2026-12-11T01:30:00.000Z" -> "10/12/2026 22:30" (en UTC ya era el 11, aca todavia es el 10)
export function formatearFechaHora(iso: string): string {
  const partes = new Intl.DateTimeFormat("es-AR", {
    timeZone: "America/Argentina/Buenos_Aires",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(iso));
  const parte = (tipo: Intl.DateTimeFormatPartTypes) => partes.find((p) => p.type === tipo)?.value;
  return `${parte("day")}/${parte("month")}/${parte("year")} ${parte("hour")}:${parte("minute")}`;
}

// el dia y el mes corto de una fecha de calendario, para el "bloque de calendario" de las tarjetas
// ej "2020-07-01T00:00:00.000Z" -> { dia: "1", mes: "jul" }. en UTC: es una fecha de calendario, no un momento
const MESES_CORTOS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
export function partesDeFecha(iso: string): { dia: string; mes: string } {
  const fecha = new Date(iso);
  return { dia: String(fecha.getUTCDate()), mes: MESES_CORTOS[fecha.getUTCMonth()] };
}

// un mes "AAAA-MM" en texto: corto para el eje de un grafico ("Jul") o largo para leerlo entero ("Julio 2026")
const MESES_LARGOS = [
  "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
  "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre",
];
export function textoMes(mes: string, forma: "corto" | "largo"): string {
  const [anio, numero] = mes.split("-");
  const indice = Number(numero) - 1;
  // el corto con mayuscula inicial ("Jul"): es la etiqueta de una columna, no una palabra en el medio de una frase
  return forma === "corto" ? MESES_LARGOS[indice]!.slice(0, 3) : `${MESES_LARGOS[indice]} ${anio}`;
}

// el dia de hoy en Argentina, para el saludo del panel ("Miércoles 10 de diciembre")
// con la zona horaria fija: a las 23 hs de aca en UTC ya es el dia siguiente
export function textoHoy(ahora: Date = new Date()): string {
  const partes = new Intl.DateTimeFormat("es-AR", {
    timeZone: "America/Argentina/Buenos_Aires",
    weekday: "long",
    day: "numeric",
    month: "long",
  }).formatToParts(ahora);
  const parte = (tipo: Intl.DateTimeFormatPartTypes) => partes.find((p) => p.type === tipo)!.value;
  const dia = parte("weekday");
  return `${dia[0]!.toUpperCase()}${dia.slice(1)} ${parte("day")} de ${parte("month")}`;
}

// una fecha de calendario corta para las tablas ("8 dic"). si es de otro año le suma el año ("8 dic 2025")
// el año de "hoy" en Argentina: el 31/12 a las 22 hs aca, en UTC ya es el año siguiente
export function formatearFechaCorta(iso: string, hoy: Date = new Date()): string {
  const [anio, mes, dia] = iso.slice(0, 10).split("-");
  const anioHoy = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Argentina/Buenos_Aires", year: "numeric" }).format(hoy);
  const texto = `${Number(dia)} ${MESES_LARGOS[Number(mes) - 1]!.slice(0, 3).toLowerCase()}`;
  return anio === anioHoy ? texto : `${texto} ${anio}`;
}
