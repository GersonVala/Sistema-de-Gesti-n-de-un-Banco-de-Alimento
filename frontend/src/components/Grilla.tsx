// una grilla de recuadros con la paginacion del back: lo mismo q hace la tabla, pero para datos q se leen
// de a uno (un directorio, un catalogo, eventos) y no se comparan en columnas
// la usan las pantallas con useListadoPaginado: le pasan la pagina, el total y q dibujar por cada item
import type { CSSProperties, ReactNode } from "react";
import { Pagination, Spin } from "antd";
import EsqueletoListado from "./EsqueletoListado";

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
  // lo q se muestra si no hay nada (ej <Vacio />)
  vacio: ReactNode;
  // ancho minimo de cada recuadro: entran tantas columnas como quepan
  anchoMinimo?: number;
  // "grilla" (recuadros) o "lista" (renglones compactos): cambia solo como se acomodan
  forma?: "grilla" | "lista";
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
  vacio,
  anchoMinimo = 280,
  forma = "grilla",
  children,
}: GrillaProps<T>) {
  const lista = (elementos: T[], nombre: string) => (
    <ul
      aria-label={nombre}
      className={forma === "lista" ? "lista-filas" : "grilla"}
      style={{ "--grilla-min": `${anchoMinimo}px` } as CSSProperties}
    >
      {/* --i: el orden de cada recuadro, para q entren uno atras del otro (ver .grilla en index.css) */}
      {elementos.map((item, i) => (
        <li key={clave(item)} style={{ "--i": Math.min(i, 12) } as CSSProperties}>
          {children(item)}
        </li>
      ))}
    </ul>
  );

  // la primera carga (todavia sin nada): recuadros esqueleto con la forma de las tarjetas
  if (cargando && items.length === 0) {
    return <EsqueletoListado forma={forma === "lista" ? "tabla" : "tarjetas"} anchoMinimo={anchoMinimo} />;
  }

  return (
    <Spin spinning={cargando}>
      {items.length === 0 ? (
        vacio
      ) : (
        // ul + li: el lector de pantalla anuncia "lista, 10 elementos"
        lista(items, etiqueta)
      )}
      {total > 0 && (
        <Pagination
          className="grilla-paginas"
          align="end"
          current={pagina}
          pageSize={limite}
          total={total}
          showSizeChanger={false}
          onChange={(nueva) => onPagina(nueva)}
        />
      )}
    </Spin>
  );
}
