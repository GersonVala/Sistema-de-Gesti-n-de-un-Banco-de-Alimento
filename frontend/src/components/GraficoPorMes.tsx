// barras agrupadas por mes: donaciones recibidas y entregas hechas, una al lado de la otra
// en HTML y no en SVG: asi se adapta al ancho de la pantalla sin achicar las letras
// para el lector de pantalla el dibujo se saltea y los mismos numeros van en una tabla
import type { CSSProperties } from "react";
import { Tooltip } from "antd";
import { COLORES } from "../configs/tema";
import { textoMes } from "../utils/fechas";

export interface DatoMes {
  mes: string;
  donaciones: number;
  entregas: number;
}

// las dos series: el color sigue a la serie (siempre el mismo), nunca al orden
const SERIES = [
  { campo: "donaciones", nombre: "Donaciones", color: COLORES.violeta, singular: "donación", plural: "donaciones" },
  { campo: "entregas", nombre: "Entregas", color: COLORES.doradoGrafico, singular: "entrega", plural: "entregas" },
] as const;

// el tope del eje "redondo" (multiplo de 1, 2 o 5) y cada cuanto va una linea de referencia
// ej maximo 8 -> lineas cada 2 hasta 8. nunca menos de 4, asi pocos datos no llenan todo el alto
function escala(maximo: number) {
  const tope = Math.max(maximo, 4);
  const crudo = tope / 4;
  const potencia = 10 ** Math.floor(Math.log10(crudo));
  const paso = [1, 2, 5, 10].map((m) => m * potencia).find((p) => p >= crudo)!;
  return { paso, tope: paso * Math.ceil(tope / paso) };
}

const cantidad = (valor: number, singular: string, plural: string) => `${valor} ${valor === 1 ? singular : plural}`;

export default function GraficoPorMes({ titulo, datos }: { titulo: string; datos: DatoMes[] }) {
  const { paso, tope } = escala(Math.max(0, ...datos.flatMap((d) => [d.donaciones, d.entregas])));
  const lineas = Array.from({ length: tope / paso + 1 }, (_, i) => i * paso);
  // el alto de una barra, en % del alto del grafico
  const alto = (valor: number) => `${(valor / tope) * 100}%`;

  return (
    <div className="grafico-mes">
      <ul className="grafico-leyenda">
        {SERIES.map((serie) => (
          <li key={serie.campo}>
            <span className="grafico-muestra" style={{ background: serie.color }} aria-hidden="true" />
            {serie.nombre}
          </li>
        ))}
      </ul>

      <div className="grafico-area" aria-hidden="true">
        {/* las lineas de referencia, suaves: no le tienen q ganar a las barras */}
        {lineas.map((valor) => (
          <div key={valor} className="grafico-linea" style={{ bottom: alto(valor) } as CSSProperties}>
            <span>{valor}</span>
          </div>
        ))}
        <div className="grafico-columnas">
          {datos.map((dato) => (
            // al pasar el mouse por el mes, el detalle con los numeros exactos
            <Tooltip
              key={dato.mes}
              title={`${textoMes(dato.mes, "largo")}: ${cantidad(dato.donaciones, "donación", "donaciones")} y ${cantidad(dato.entregas, "entrega", "entregas")}`}
            >
              <div className="grafico-columna">
                {SERIES.map((serie) =>
                  // un valor en 0 no dibuja barra, pero guarda su lugar: asi cada serie queda siempre del mismo lado
                  dato[serie.campo] > 0 ? (
                    <div
                      key={serie.campo}
                      className="grafico-barra"
                      data-valor={dato[serie.campo]}
                      style={{ height: alto(dato[serie.campo]), background: serie.color }}
                    />
                  ) : (
                    <div key={serie.campo} className="grafico-barra-vacia" />
                  ),
                )}
              </div>
            </Tooltip>
          ))}
        </div>
      </div>

      <div className="grafico-eje-x" aria-hidden="true">
        {datos.map((dato) => (
          <span key={dato.mes}>{textoMes(dato.mes, "corto")}</span>
        ))}
      </div>

      <table className="solo-lector">
        <caption>{titulo}</caption>
        <thead>
          <tr>
            <th scope="col">Mes</th>
            {SERIES.map((serie) => (
              <th key={serie.campo} scope="col">
                {serie.nombre}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {datos.map((dato) => (
            <tr key={dato.mes}>
              <th scope="row">{textoMes(dato.mes, "largo")}</th>
              <td>{dato.donaciones}</td>
              <td>{dato.entregas}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
