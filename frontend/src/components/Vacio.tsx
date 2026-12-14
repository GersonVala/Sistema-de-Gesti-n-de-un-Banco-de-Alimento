// lo q muestra un listado sin nada: la caja vacia dibujada, q pasa y (si sirve) q hacer
import type { ReactNode } from "react";
import { Typography } from "antd";
import Ilustracion from "./Ilustracion";

interface VacioProps {
  texto: string;
  // q puede hacer la persona (ej "Cargá el primero con Nuevo donante.")
  ayuda?: string;
  // un boton para hacerlo ahi mismo (opcional)
  accion?: ReactNode;
}

export default function Vacio({ texto, ayuda, accion }: VacioProps) {
  return (
    <div className="vacio">
      <Ilustracion nombre="vacio" ancho={120} animada />
      <Typography.Text strong>{texto}</Typography.Text>
      {ayuda && <Typography.Text type="secondary">{ayuda}</Typography.Text>}
      {accion && <div className="vacio-accion">{accion}</div>}
    </div>
  );
}
