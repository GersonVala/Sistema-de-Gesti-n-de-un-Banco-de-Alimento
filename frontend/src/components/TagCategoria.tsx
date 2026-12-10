// la categoria de un producto con su color: en una tabla larga se ve de un vistazo q es lacteo y q es almacen
// el texto va siempre: el color acompaña, no reemplaza (hay gente q no distingue colores)
// colores pastel propios (ver tema.ts): el rojo, el naranja y el verde quedan para los estados
import { Tag } from "antd";
import { COLORES_CATEGORIA } from "../configs/tema";
import { TEXTO_CATEGORIA, type CategoriaProducto } from "../services/productos";

export default function TagCategoria({ categoria }: { categoria: CategoriaProducto }) {
  const { fondo, texto } = COLORES_CATEGORIA[categoria];
  return (
    <Tag bordered={false} style={{ background: fondo, color: texto }}>
      {TEXTO_CATEGORIA[categoria]}
    </Tag>
  );
}
