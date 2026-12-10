// la categoria de un producto con su color: en una tabla larga se ve de un vistazo q es lacteo y q es almacen
// el texto va siempre: el color acompaña, no reemplaza (hay gente q no distingue colores)
import { Tag } from "antd";
import { TEXTO_CATEGORIA, type CategoriaProducto } from "../services/productos";

// colores de la paleta de antd (ya vienen con buen contraste para el texto del tag)
const COLOR_CATEGORIA: Record<CategoriaProducto, string> = {
  ALMACEN: "gold",
  LACTEOS: "blue",
  FRUTAS_Y_VERDURAS: "green",
  CARNES: "red",
  BEBIDAS: "cyan",
  HIGIENE_Y_LIMPIEZA: "purple",
  OTROS: "default",
};

export default function TagCategoria({ categoria }: { categoria: CategoriaProducto }) {
  return <Tag color={COLOR_CATEGORIA[categoria]}>{TEXTO_CATEGORIA[categoria]}</Tag>;
}
