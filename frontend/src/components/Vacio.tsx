// lo q muestra una tabla sin filas: la caja vacia dibujada, q pasa y (si sirve) q hacer
import { Typography } from "antd";
import Ilustracion from "./Ilustracion";

interface VacioProps {
  texto: string;
  // q puede hacer la persona (ej "Cargá el primero con Nuevo donante.")
  ayuda?: string;
}

export default function Vacio({ texto, ayuda }: VacioProps) {
  return (
    <div className="vacio">
      <Ilustracion nombre="vacio" ancho={120} />
      <Typography.Text strong>{texto}</Typography.Text>
      {ayuda && <Typography.Text type="secondary">{ayuda}</Typography.Text>}
    </div>
  );
}
