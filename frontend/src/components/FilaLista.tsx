// un renglon de una lista compacta (productos, solicitudes): todo en una fila, sin el alto de una tarjeta
// marca a la izquierda (ej el icono de la categoria), titulo y detalle, etiqueta y acciones a la derecha
import type { ReactNode } from "react";

interface FilaListaProps {
  titulo: ReactNode;
  // lo q va a la izquierda (ej el circulo de la categoria o las iniciales)
  marca?: ReactNode;
  // una o dos lineas chicas abajo del titulo
  detalle?: ReactNode;
  // un tag (ej la categoria o el estado)
  etiqueta?: ReactNode;
  // el menu "⋯" o un boton
  acciones?: ReactNode;
}

export default function FilaLista({ titulo, marca, detalle, etiqueta, acciones }: FilaListaProps) {
  return (
    <div className="fila-lista">
      {marca}
      <div className="fila-lista-textos">
        {/* h2: cada renglon es una pieza del listado, el lector de pantalla salta de uno a otro */}
        <h2 className="fila-lista-titulo">{titulo}</h2>
        {detalle && <div className="fila-lista-detalle">{detalle}</div>}
      </div>
      {etiqueta && <div className="fila-lista-etiqueta">{etiqueta}</div>}
      {acciones && <div className="fila-lista-acciones">{acciones}</div>}
    </div>
  );
}
