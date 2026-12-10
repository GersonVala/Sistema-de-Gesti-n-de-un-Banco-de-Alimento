// cuanto lleva una campaña en curso: "Día 3 de 5" y una barra q se va llenando
// los dos extremos cuentan (una campaña del 10 al 12 dura 3 dias); el dia de hoy sale de Argentina (diasHasta)
import { Progress } from "antd";
import { COLORES } from "../configs/tema";
import { diasHasta } from "../utils/fechas";

interface ProgresoCampaniaProps {
  fechaInicio: string;
  fechaFin: string;
}

export default function ProgresoCampania({ fechaInicio, fechaFin }: ProgresoCampaniaProps) {
  const desdeInicio = -diasHasta(fechaInicio); // cuantos dias pasaron desde q empezo (0 = empezo hoy)
  const total = diasHasta(fechaFin) + desdeInicio + 1;
  const dia = desdeInicio + 1;

  return (
    <div className="progreso-campania">
      <span>{total === 1 ? "Es hoy" : `Día ${dia} de ${total}`}</span>
      {/* la barra es solo dibujo: el texto de arriba ya dice lo mismo */}
      <Progress
        aria-hidden="true"
        percent={Math.round((dia / total) * 100)}
        showInfo={false}
        size="small"
        strokeColor={COLORES.violeta}
      />
    </div>
  );
}
