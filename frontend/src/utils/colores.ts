// los colores CON SIGNIFICADO de la app: urgencia, estados y categorias
// cada tono es un fondo claro + su texto oscuro, y TODOS pasan AA (4.5:1, lo controla colores.test.ts)
// no uso los colores de las etiquetas de antd: su naranja, su verde y su dorado no llegan al contraste minimo
import type { CategoriaProducto } from "../services/productos";
import type { EstadoEntrega } from "../services/entregas";
import type { EstadoCampania } from "../services/campanias";

export interface Tono {
  fondo: string;
  texto: string;
}

// los tonos de estado y urgencia. el rojo, el naranja y el verde son SOLO para esto
export const TONOS = {
  rojoFuerte: { fondo: "#c8102e", texto: "#ffffff" }, // vencido: lo mas urgente, solido
  rojo: { fondo: "#fdecee", texto: "#a8071a" }, // vence hoy o mañana, entrega atrasada
  naranja: { fondo: "#fff1e0", texto: "#ad4e00" }, // alerta: vence esta semana, entrega de hoy
  amarillo: { fondo: "#fff6d6", texto: "#6e5100" }, // pendiente: hay q hacer algo
  verde: { fondo: "#e4f4e8", texto: "#1e6b34" }, // ok: entregada, en curso, resuelta
  azul: { fondo: "#e5effc", texto: "#1d4f91" }, // informacion: proxima, en N dias
  gris: { fondo: "#efeff2", texto: "#4a4a55" }, // terminado o sin urgencia
  violeta: { fondo: "#efe8f7", texto: "#583088" }, // de la marca, sin significado de estado
} as const satisfies Record<string, Tono>;

export type NombreTono = keyof typeof TONOS;

// las categorias de producto: pasteles propios (ninguno rojo, naranja ni verde)
export const TONO_CATEGORIA: Record<CategoriaProducto, Tono> = {
  ALMACEN: { fondo: "#efe4fb", texto: "#5b2a86" }, // lila
  LACTEOS: { fondo: "#ddf0fa", texto: "#145a7a" }, // celeste
  FRUTAS_Y_VERDURAS: { fondo: "#d9f2ee", texto: "#1a5e57" }, // menta azulada
  CARNES: { fondo: "#fbe4ee", texto: "#8a2350" }, // rosa
  BEBIDAS: { fondo: "#e2e9fb", texto: "#2b4a9a" }, // azul
  HIGIENE_Y_LIMPIEZA: { fondo: "#ebe9fb", texto: "#47408f" }, // lavanda
  OTROS: { fondo: "#eeedf1", texto: "#4a4557" }, // gris
};

// el estado de una entrega: pendiente es lo q hay q hacer, entregada salio bien, cancelada ya no importa
export const TONO_ESTADO_ENTREGA: Record<EstadoEntrega, NombreTono> = {
  PENDIENTE: "amarillo",
  ENTREGADA: "verde",
  CANCELADA: "gris",
};

// el estado de una campaña segun sus fechas
export const TONO_ESTADO_CAMPANIA: Record<EstadoCampania, NombreTono> = {
  EN_CURSO: "verde",
  PROXIMA: "azul",
  FINALIZADA: "gris",
};
