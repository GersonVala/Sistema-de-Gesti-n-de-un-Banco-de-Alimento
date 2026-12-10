// el icono de una categoria adentro de un circulo con su color pastel
// decorativo (aria-hidden): al lado siempre se escribe el producto o la categoria
import type { CSSProperties } from "react";
import IconoCategoria from "./IconoCategoria";
import type { CategoriaProducto } from "../services/productos";
import { TONO_CATEGORIA } from "../utils/colores";

export default function CirculoCategoria({ categoria }: { categoria: CategoriaProducto }) {
  const tono = TONO_CATEGORIA[categoria];
  return (
    <span
      className="circulo-categoria"
      data-categoria={categoria}
      aria-hidden="true"
      style={{ background: tono.fondo, color: tono.texto } as CSSProperties}
    >
      <IconoCategoria categoria={categoria} />
    </span>
  );
}
