import { Schema, model } from "mongoose";

// listas cerradas: si fueran texto libre, uno cargaria "kg", otro "Kg" y otro "kilos"
// y despues el stock por producto no se podria sumar ni filtrar bien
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

// el catalogo de productos: los lotes de cada donacion dicen de q producto son
export interface IProducto {
  nombre: string;
  categoria: CategoriaProducto;
  unidadMedida: UnidadMedida;
}

const productoSchema = new Schema<IProducto>(
  {
    // sin unique aca: el indice unico va abajo, con collation (asi "Arroz" y "arroz" cuentan como el mismo)
    nombre: {
      type: String,
      required: [true, "El nombre es obligatorio"],
      trim: true,
      maxlength: [80, "El nombre puede tener hasta 80 caracteres"],
    },
    categoria: {
      type: String,
      enum: { values: Object.values(CATEGORIA_PRODUCTO), message: "La categoría {VALUE} no existe" },
      required: [true, "La categoría es obligatoria"],
    },
    unidadMedida: {
      type: String,
      enum: { values: Object.values(UNIDAD_MEDIDA), message: "La unidad de medida {VALUE} no existe" },
      required: [true, "La unidad de medida es obligatoria"],
    },
  },
  { timestamps: true },
);

// indice UNICO del nombre sin importar mayusculas ni tildes:
// collation strength 1 = compara solo las letras base, asi "Azúcar", "azucar" y "AZUCAR" son el mismo nombre
// si se repite, mongo tira E11000 y el middleware de errores responde 409
productoSchema.index({ nombre: 1 }, { unique: true, collation: { locale: "es", strength: 1 } });

export const Producto = model<IProducto>("Producto", productoSchema);
