// un recuadro de la grilla: marca a la izquierda (iniciales, fecha...), titulo, datos,
// el menu "⋯" arriba a la derecha y (si hay) botones grandes abajo
import type { ReactNode } from "react";

interface TarjetaProps {
  titulo: ReactNode;
  // una linea abajo del titulo (ej el tipo de donante)
  subtitulo?: ReactNode;
  // lo q va a la izquierda del titulo (ej las iniciales o el bloque de fecha)
  marca?: ReactNode;
  // un tag arriba a la derecha (ej el estado)
  etiqueta?: ReactNode;
  // los datos del recuadro
  children?: ReactNode;
  // el menu "⋯" (editar, eliminar): arriba a la derecha, asi no ocupa un renglon entero
  menu?: ReactNode;
  // algo q ya paso (ej una campaña finalizada): se ve mas apagado
  apagada?: boolean;
  // botones grandes abajo (ej "Asignar contraseña"). si no hay, no se dibuja la linea de separacion
  acciones?: ReactNode;
  // 2 en las grillas de una pantalla (abajo del h1), 3 si va adentro de una seccion con su h2 (ej el panel)
  nivelTitulo?: 2 | 3;
}

export default function Tarjeta({ titulo, subtitulo, marca, etiqueta, children, menu, acciones, nivelTitulo = 2, apagada = false }: TarjetaProps) {
  const Titulo = nivelTitulo === 3 ? "h3" : "h2";
  return (
    // article = una pieza de contenido completa por si sola (el lector de pantalla la puede recorrer de a una)
    <article className={apagada ? "tarjeta tarjeta-apagada" : "tarjeta"}>
      <div className="tarjeta-cabecera">
        {marca}
        <div className="tarjeta-titulos">
          {/* los titulos van en orden (h1 la pantalla, h2 la seccion o la tarjeta...): asi navega el lector de pantalla */}
          <Titulo className="tarjeta-titulo">{titulo}</Titulo>
          {subtitulo && <div className="tarjeta-subtitulo">{subtitulo}</div>}
        </div>
        {etiqueta && <div className="tarjeta-etiqueta">{etiqueta}</div>}
        {menu && <div className="tarjeta-menu">{menu}</div>}
      </div>
      {children && <div className="tarjeta-cuerpo">{children}</div>}
      {acciones && <div className="tarjeta-acciones">{acciones}</div>}
    </article>
  );
}
