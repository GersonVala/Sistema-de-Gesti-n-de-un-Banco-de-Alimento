// lo q se ve mientras llega la PRIMERA pagina de un listado: la forma de lo q va a aparecer (tarjetas o renglones)
// asi la pantalla no salta cuando llegan los datos. las cargas siguientes (cambiar de pagina, filtrar)
// siguen con el spinner encima de lo q ya se ve
import type { CSSProperties } from "react";
import { Skeleton } from "antd";

interface EsqueletoListadoProps {
  forma: "tarjetas" | "tabla";
  cantidad?: number;
  // el mismo ancho minimo q la grilla de verdad
  anchoMinimo?: number;
}

export default function EsqueletoListado({ forma, cantidad = 6, anchoMinimo = 280 }: EsqueletoListadoProps) {
  return (
    <div role="status" aria-label="Cargando">
      {forma === "tarjetas" ? (
        <ul className="grilla" aria-hidden="true" style={{ "--grilla-min": `${anchoMinimo}px` } as CSSProperties}>
          {Array.from({ length: cantidad }, (_, i) => (
            <li key={i}>
              <div className="tarjeta">
                <Skeleton active avatar paragraph={{ rows: 2 }} />
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <Skeleton active title={false} paragraph={{ rows: 5 }} />
      )}
    </div>
  );
}
