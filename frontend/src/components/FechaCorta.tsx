// una fecha corta en una tabla ("8 dic"): se lee mas rapido que "08/12/2026"
// <time> le dice al navegador (y al lector de pantalla) q es una fecha; al pasar el mouse se ve completa
import { formatearFecha, formatearFechaCorta } from "../utils/fechas";

export default function FechaCorta({ fecha }: { fecha: string }) {
  return (
    <time dateTime={fecha.slice(0, 10)} title={formatearFecha(fecha)}>
      {formatearFechaCorta(fecha)}
    </time>
  );
}
