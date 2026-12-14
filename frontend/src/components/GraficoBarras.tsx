// barras horizontales: un nombre, una barra y su valor escrito (ej las organizaciones q mas recibieron)
// el valor esta escrito al lado, asi se lee sin depender de la barra ni del color
import { COLORES } from "../configs/tema";

export interface DatoBarra {
  clave: string;
  nombre: string;
  valor: number;
}

interface GraficoBarrasProps {
  // el nombre de la lista para el lector de pantalla
  etiqueta: string;
  datos: DatoBarra[];
  // el valor en texto, con su unidad (ej "6 entregas")
  textoValor: (valor: number) => string;
}

export default function GraficoBarras({ etiqueta, datos, textoValor }: GraficoBarrasProps) {
  // la mas larga llena todo el ancho y el resto es proporcional (si todas valen 0, ninguna se dibuja)
  const maximo = Math.max(0, ...datos.map((d) => d.valor));
  // si todos valen lo mismo, todas las barras quedarian al 100%: no dicen nada, queda la lista con el valor
  const iguales = datos.length > 1 && datos.every((d) => d.valor === datos[0]!.valor);

  return (
    <ul aria-label={etiqueta} className={iguales ? "grafico-barras sin-barras" : "grafico-barras"}>
      {datos.map((dato) => (
        <li key={dato.clave}>
          <span className="grafico-barras-nombre">{dato.nombre}</span>
          {!iguales && (
            <div className="grafico-barras-pista" aria-hidden="true">
              <div
                className="grafico-barras-relleno"
                style={{ width: `${maximo > 0 ? (dato.valor / maximo) * 100 : 0}%`, background: COLORES.violeta }}
              />
            </div>
          )}
          <span className="grafico-barras-valor">{textoValor(dato.valor)}</span>
        </li>
      ))}
    </ul>
  );
}
