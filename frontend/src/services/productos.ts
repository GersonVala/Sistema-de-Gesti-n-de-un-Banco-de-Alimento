// todo lo de productos contra el back (mismo patron q donantes y organizaciones)
import { api } from "./api";

// listas cerradas, iguales a las del back
export const UNIDAD_MEDIDA = {
  KG: "KG",
  LITRO: "LITRO",
  UNIDAD: "UNIDAD",
} as const;

export type UnidadMedida = (typeof UNIDAD_MEDIDA)[keyof typeof UNIDAD_MEDIDA];

export const CATEGORIA_PRODUCTO = {
  ALMACEN: "ALMACEN",
  LACTEOS: "LACTEOS",
  FRUTAS_Y_VERDURAS: "FRUTAS_Y_VERDURAS",
  CARNES: "CARNES",
  BEBIDAS: "BEBIDAS",
  HIGIENE_Y_LIMPIEZA: "HIGIENE_Y_LIMPIEZA",
  OTROS: "OTROS",
} as const;

export type CategoriaProducto = (typeof CATEGORIA_PRODUCTO)[keyof typeof CATEGORIA_PRODUCTO];

// como se muestra cada valor. Record<..., string> obliga a tener un texto para CADA uno
export const TEXTO_UNIDAD_MEDIDA: Record<UnidadMedida, string> = {
  KG: "Kilos",
  LITRO: "Litros",
  UNIDAD: "Unidades",
};

export const TEXTO_CATEGORIA: Record<CategoriaProducto, string> = {
  ALMACEN: "Almacén",
  LACTEOS: "Lácteos",
  FRUTAS_Y_VERDURAS: "Frutas y verduras",
  CARNES: "Carnes",
  BEBIDAS: "Bebidas",
  HIGIENE_Y_LIMPIEZA: "Higiene y limpieza",
  OTROS: "Otros",
};

// opciones para los Select, armadas desde los textos
export const OPCIONES_UNIDAD_MEDIDA = Object.values(UNIDAD_MEDIDA).map((u) => ({ value: u, label: TEXTO_UNIDAD_MEDIDA[u] }));
export const OPCIONES_CATEGORIA = Object.values(CATEGORIA_PRODUCTO).map((c) => ({ value: c, label: TEXTO_CATEGORIA[c] }));

export interface DatosProducto {
  nombre: string;
  categoria: CategoriaProducto;
  unidadMedida: UnidadMedida;
}

export interface Producto extends DatosProducto {
  _id: string;
}

export interface FiltrosProductos {
  pagina: number;
  limite: number;
  categoria?: CategoriaProducto;
  busqueda?: string;
}

export interface PaginaProductos {
  productos: Producto[];
  total: number;
  pagina: number;
  limite: number;
}

// GET /productos?pagina=1&limite=10&categoria=LACTEOS&busqueda=leche
export async function listarProductos(filtros: FiltrosProductos): Promise<PaginaProductos> {
  const { data } = await api.get<PaginaProductos>("/productos", { params: filtros });
  return data;
}

export async function crearProducto(datos: DatosProducto): Promise<Producto> {
  const { data } = await api.post<{ producto: Producto }>("/productos", datos);
  return data.producto;
}

export async function actualizarProducto(id: string, datos: DatosProducto): Promise<Producto> {
  const { data } = await api.put<{ producto: Producto }>(`/productos/${id}`, datos);
  return data.producto;
}

export async function eliminarProducto(id: string): Promise<void> {
  await api.delete(`/productos/${id}`);
}
