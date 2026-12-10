// las cantidades escritas como las lee una persona: "12,5 kg", "6 litros", "1 unidad"
// (lo usan los mensajes de error del back, ej "hay 6 litros disponibles")
import type { UnidadMedida } from "../models/producto.model.js";

const UNIDAD_CORTA: Record<UnidadMedida, [singular: string, plural: string]> = {
  KG: ["kg", "kg"],
  LITRO: ["litro", "litros"],
  UNIDAD: ["unidad", "unidades"],
};

export function formatearCantidad(cantidad: number, unidad: UnidadMedida): string {
  return `${cantidad.toLocaleString("es-AR")} ${UNIDAD_CORTA[unidad][cantidad === 1 ? 0 : 1]}`;
}

// redondea a 3 decimales: sumar y restar con coma en JS deja restos (0.1 + 0.2 = 0.30000000000000004)
export function redondear(valor: number): number {
  return Math.round(valor * 1000) / 1000;
}
