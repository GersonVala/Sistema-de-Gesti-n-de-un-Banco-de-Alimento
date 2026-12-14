// el icono de cada categoria de producto
// antd no trae iconos de comida (AppleOutlined es el logo de Apple, no una manzana): los dibujo aca,
// con el mismo trazo q los de antd, y los envuelvo con su componente Icon (mismo tamaño, color y alineacion)
import type { ReactNode } from "react";
import Icon from "@ant-design/icons";
import type { CategoriaProducto } from "../services/productos";

// cada dibujo en una grilla de 16x16, con linea redondeada del color del texto
const DIBUJOS: Record<CategoriaProducto, ReactNode> = {
  // una bolsa de almacen
  ALMACEN: (
    <>
      <path d="M3 5h10l-1 9H4z" />
      <path d="M6 5V4a2 2 0 0 1 4 0v1" />
    </>
  ),
  // un carton de leche
  LACTEOS: (
    <>
      <path d="M5 1.5h6M5 1.5 4 4v10.5h8V4l-1-2.5M4 4h8" />
      <path d="M6.5 8.5h3" />
    </>
  ),
  // una manzana con su hoja
  FRUTAS_Y_VERDURAS: (
    <>
      <path d="M8 4.5c-1.5-1-5-1-5 3 0 3 2 6 3.5 6 .7 0 1-.4 1.5-.4s.8.4 1.5.4c1.5 0 3.5-3 3.5-6 0-4-3.5-4-5-3z" />
      <path d="M8 4.5c0-1.5.5-2.5 2-3" />
    </>
  ),
  // un bife con su hueso
  CARNES: (
    <>
      <path d="M3 9c0-4 4-6.5 7-5.5s3.5 4 1.5 6.5S7 13 5 12 3 10.5 3 9z" />
      <circle cx="9" cy="7" r="1.5" />
    </>
  ),
  // una botella
  BEBIDAS: (
    <>
      <path d="M6.5 1.5h3M7 1.5v3L5.5 6.5v8h5v-8L9 4.5v-3" />
      <path d="M5.5 9.5h5" />
    </>
  ),
  // un frasco de jabon con dosificador
  HIGIENE_Y_LIMPIEZA: (
    <>
      <path d="M5 7h6v7.5H5zM7 7V4.5h2V7M9 4.5h2.5" />
      <path d="M6.5 10.5h3" />
    </>
  ),
  // una caja
  OTROS: (
    <>
      <path d="M2.5 5 8 2.5 13.5 5v6.5L8 14l-5.5-2.5z" />
      <path d="M2.5 5 8 7.5 13.5 5M8 7.5V14" />
    </>
  ),
};

export default function IconoCategoria({ categoria }: { categoria: CategoriaProducto }) {
  return (
    <Icon
      aria-hidden="true"
      component={() => (
        <svg
          viewBox="0 0 16 16"
          width="1em"
          height="1em"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.4}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {DIBUJOS[categoria]}
        </svg>
      )}
    />
  );
}
