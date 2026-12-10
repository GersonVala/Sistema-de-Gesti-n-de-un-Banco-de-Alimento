// una grilla de recuadros con la paginacion del back: lo mismo q hace la tabla, pero para datos q se leen
// de a uno (un directorio, un catalogo, eventos) y no se comparan en columnas
// la usan las pantallas con useListadoPaginado: le pasan la pagina, el total y q dibujar por cada item
import type { CSSProperties, ReactNode } from "react";
import { Pagination, Spin } from "antd";

interface GrillaProps<T> {
  // el nombre de la lista para el lector de pantalla (ej "Organizaciones")
  etiqueta: string;
  items: T[];
  clave: (item: T) => string;
  cargando: boolean;
  total: number;
  pagina: number;
  limite: number;
  onPagina: (pagina: number) => void;
  textoTotal: (total: number) => string;
  // lo q se muestra si no hay nada (ej <Vacio />)
  vacio: ReactNode;
  // ancho minimo de cada recuadro: entran tantas columnas como quepan
  anchoMinimo?: number;
  children: (item: T) => ReactNode;
}

export default function Grilla<T>({
  etiqueta,
  items,
  clave,
  cargando,
  total,
  pagina,
  limite,
  onPagina,
  textoTotal,
  vacio,
  anchoMinimo = 280,
  children,
}: GrillaProps<T>) {
  return (
    <Spin spinning={cargando}>
      {items.length === 0 && !cargando ? (
        vacio
      ) : (
        // ul + li: el lector de pantalla anuncia "lista, 10 elementos"
        <ul aria-label={etiqueta} className="grilla" style={{ "--grilla-min": `${anchoMinimo}px` } as CSSProperties}>
          {/* --i: el orden de cada recuadro, para q entren uno atras del otro (ver .grilla en index.css) */}
          {items.map((item, i) => (
            <li key={clave(item)} style={{ "--i": Math.min(i, 12) } as CSSProperties}>
              {children(item)}
            </li>
          ))}
        </ul>
      )}
      {total > 0 && (
        <Pagination
          className="grilla-paginas"
          align="end"
          current={pagina}
          pageSize={limite}
          total={total}
          showSizeChanger={false}
          showTotal={textoTotal}
          onChange={(nueva) => onPagina(nueva)}
        />
      )}
    </Spin>
  );
}
