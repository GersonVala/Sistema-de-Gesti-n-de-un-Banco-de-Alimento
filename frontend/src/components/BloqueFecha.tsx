// una fecha como hoja de calendario (el dia grande y el mes abajo), para lo q se busca por "cuando"
// es decorativo: la fecha completa siempre esta escrita en la tarjeta
import { partesDeFecha } from "../utils/fechas";

export default function BloqueFecha({ fecha }: { fecha: string }) {
  const { dia, mes } = partesDeFecha(fecha);
  return (
    <div className="bloque-fecha" aria-hidden="true">
      <span className="bloque-fecha-dia">{dia}</span>
      <span className="bloque-fecha-mes">{mes}</span>
    </div>
  );
}
