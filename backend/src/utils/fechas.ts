// el dia de hoy en Argentina, a las 00:00 UTC (asi se guardan todas las fechas "de calendario": ingreso, vencimiento)
// no uso new Date() pelado xq el servidor puede estar en otro huso horario: a las 22 hs de aca, en UTC ya es mañana
// "en-CA" es solo un truco para q el formato salga como AAAA-MM-DD
export function hoyEnArgentina(): Date {
  const dia = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Argentina/Buenos_Aires" }).format(new Date());
  return new Date(`${dia}T00:00:00.000Z`);
}
