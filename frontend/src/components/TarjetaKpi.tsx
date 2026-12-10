// un indicador del panel: el numero grande, q es, un dato de contexto, y lleva a su pantalla
// es un link entero (no un boton adentro de una tarjeta): se puede abrir con el teclado o en otra pestaña
import type { CSSProperties, ReactNode } from "react";
import { Skeleton } from "antd";
import { Link } from "react-router-dom";
import { useContador } from "../hooks/useContador";
import { TONOS } from "../utils/colores";

interface TarjetaKpiProps {
  etiqueta: string;
  // undefined mientras carga: muestra un esqueleto, no un 0
  valor: number | undefined;
  destino: string;
  icono: ReactNode;
  // una linea chica abajo (ej "2 más que noviembre")
  contexto?: string;
  // "alerta" para lo q hay q atender (ej los lotes por vencer)
  tono?: "normal" | "alerta";
}

export default function TarjetaKpi({ etiqueta, valor, destino, icono, contexto, tono = "normal" }: TarjetaKpiProps) {
  const contado = useContador(valor);
  const colores = tono === "alerta" ? TONOS.naranja : TONOS.violeta;

  return (
    <Link
      to={destino}
      className="kpi"
      data-tono={tono}
      style={{ "--kpi-fondo": colores.fondo, "--kpi-color": colores.texto } as CSSProperties}
    >
      <span className="kpi-icono" aria-hidden="true">
        {icono}
      </span>
      <span className="kpi-textos">
        {valor === undefined ? (
          <Skeleton.Button active size="small" />
        ) : (
          <span className="kpi-numero">
            {/* el que cuenta es solo para la vista; el lector de pantalla lee el valor final */}
            <span aria-hidden="true">{contado}</span>
            <span className="solo-lector">{valor}</span>
          </span>
        )}
        <span className="kpi-etiqueta">{etiqueta}</span>
        {contexto && <span className="kpi-contexto">{contexto}</span>}
      </span>
    </Link>
  );
}
