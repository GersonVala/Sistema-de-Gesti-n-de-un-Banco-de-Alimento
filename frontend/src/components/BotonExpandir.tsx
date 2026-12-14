// el boton para desplegar el detalle de una fila de tabla (los lotes de una donacion, los productos de una entrega)
// reemplaza al "+" de antd: una flecha q gira al abrir, y un nombre q dice q muestra ("Ver los lotes de ...")
import type { MouseEvent } from "react";
import { Button } from "antd";
import { RightOutlined } from "@ant-design/icons";

interface BotonExpandirProps {
  abierto: boolean;
  // q se despliega, para el nombre del boton (ej "los lotes de Almacén Don Pedro")
  texto: string;
  onClick: (evento: MouseEvent<HTMLElement>) => void;
}

export default function BotonExpandir({ abierto, texto, onClick }: BotonExpandirProps) {
  return (
    <Button
      type="text"
      size="small"
      aria-expanded={abierto}
      aria-label={`${abierto ? "Ocultar" : "Ver"} ${texto}`}
      icon={<RightOutlined aria-hidden="true" className={abierto ? "chevron chevron-abierto" : "chevron"} />}
      onClick={onClick}
    />
  );
}
