// la etiqueta de color de toda la app (estados, vencimientos, tipos)
// semibold, con un punto adelante (o un icono si lo tiene): el color acompaña, el texto es el q informa
// el tono sale de utils/colores.ts, asi todas las etiquetas pasan el contraste minimo
// data-tono: para q los tests sepan q color tiene sin depender de los estilos
import type { ReactNode } from "react";
import { Tag } from "antd";
import { TONOS, type NombreTono, type Tono } from "../utils/colores";

interface EtiquetaProps {
  // un tono con nombre (estados) o uno propio (las categorias)
  tono: NombreTono | Tono;
  icono?: ReactNode;
  children: ReactNode;
}

export default function Etiqueta({ tono, icono, children }: EtiquetaProps) {
  const { fondo, texto } = typeof tono === "string" ? TONOS[tono] : tono;
  return (
    <Tag
      bordered={false}
      className="etiqueta"
      data-tono={typeof tono === "string" ? tono : undefined}
      style={{ background: fondo, color: texto }}
      icon={icono ?? <span className="etiqueta-punto" aria-hidden="true" />}
    >
      {children}
    </Tag>
  );
}
