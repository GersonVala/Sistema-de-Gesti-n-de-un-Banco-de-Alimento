// la categoria de un producto con su color y su icono: en una lista larga se ve de un vistazo q es lacteo y q es almacen
// el texto va siempre: el color y el icono acompañan, no reemplazan (hay gente q no distingue colores)
// pasteles propios (ver utils/colores.ts): el rojo, el naranja y el verde quedan para los estados
import { TEXTO_CATEGORIA, type CategoriaProducto } from "../services/productos";
import { TONO_CATEGORIA } from "../utils/colores";
import Etiqueta from "./Etiqueta";
import IconoCategoria from "./IconoCategoria";

export default function TagCategoria({ categoria }: { categoria: CategoriaProducto }) {
  return (
    <Etiqueta tono={TONO_CATEGORIA[categoria]} icono={<IconoCategoria categoria={categoria} />}>
      {TEXTO_CATEGORIA[categoria]}
    </Etiqueta>
  );
}
