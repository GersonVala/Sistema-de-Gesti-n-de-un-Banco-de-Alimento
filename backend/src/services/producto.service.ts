// la logica de productos: mismo patron q donantes y organizaciones
import type { QueryFilter } from "mongoose";
import { CATEGORIA_PRODUCTO, Producto, type IProducto } from "../models/producto.model.js";
import { Lote } from "../models/lote.model.js";
import { ErrorHttp } from "../utils/error-http.js";
import { regexDeBusqueda } from "../utils/busqueda.js";
import { filtroDeLista } from "../utils/filtros.js";
import { ORDEN_ALFABETICO } from "../utils/orden.js";
import type { Paginacion } from "../utils/paginacion.js";

export interface FiltrosProductos {
  categoria?: unknown;
  busqueda?: unknown;
}

export interface DatosProducto {
  nombre?: unknown;
  categoria?: unknown;
  unidadMedida?: unknown;
}

export async function listar(filtros: FiltrosProductos, { pagina, limite, salto }: Paginacion) {
  const condiciones: QueryFilter<IProducto> = {};

  const categoria = filtroDeLista(
    filtros.categoria,
    Object.values(CATEGORIA_PRODUCTO),
    (v) => `La categoría ${v} no existe`,
  );
  if (categoria) condiciones.categoria = categoria;

  const busqueda = regexDeBusqueda(filtros.busqueda);
  if (busqueda) condiciones.nombre = busqueda;

  const [productos, total] = await Promise.all([
    Producto.find(condiciones).collation(ORDEN_ALFABETICO).sort({ nombre: 1 }).skip(salto).limit(limite),
    Producto.countDocuments(condiciones),
  ]);

  return { productos, total, pagina, limite };
}

export async function obtener(id: string) {
  const producto = await Producto.findById(id);
  if (!producto) throw new ErrorHttp(404, "No existe el producto");
  return producto;
}

// el "as" es seguro: el schema valida cada campo al guardar. un nombre repetido -> E11000 -> 409
export async function crear(datos: DatosProducto) {
  return Producto.create(datos as Partial<IProducto>);
}

export async function actualizar(id: string, datos: DatosProducto) {
  const producto = await obtener(id);
  producto.set(datos);
  return producto.save();
}

export async function eliminar(id: string): Promise<void> {
  const producto = await obtener(id);
  // si hay lotes de este producto no lo dejo borrar: quedarian lotes (stock) de un producto q no existe
  if (await Lote.exists({ producto: producto._id })) {
    throw new ErrorHttp(409, "No se puede borrar el producto porque tiene lotes registrados");
  }
  await producto.deleteOne();
}
