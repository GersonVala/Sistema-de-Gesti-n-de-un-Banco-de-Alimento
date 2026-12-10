// el stock contra el back (solo lectura: cambia con las donaciones y las entregas)
import { api } from "./api";
import type { CategoriaProducto, Producto, UnidadMedida } from "./productos";

// cuanto hay de un producto. vencido = lo q hay q descartar (no se puede entregar)
export interface StockProducto {
  _id: string;
  nombre: string;
  categoria: CategoriaProducto;
  unidadMedida: UnidadMedida;
  disponible: number;
  vencido: number;
  // el vencimiento mas cercano de lo disponible (null si todo lo q queda esta vencido)
  proximoVencimiento: string | null;
}

export interface FiltrosStock {
  pagina: number;
  limite: number;
  categoria?: CategoriaProducto;
  busqueda?: string;
}

export interface PaginaStock {
  stock: StockProducto[];
  total: number;
  pagina: number;
  limite: number;
}

// un lote q vence pronto. diasRestantes lo calcula el back (0 = vence hoy)
export interface LotePorVencer {
  _id: string;
  producto: Producto;
  cantidadDisponible: number;
  fechaVencimiento: string;
  diasRestantes: number;
}

// GET /stock?pagina=1&limite=10&categoria=LACTEOS&busqueda=leche
export async function listarStock(filtros: FiltrosStock): Promise<PaginaStock> {
  const { data } = await api.get<PaginaStock>("/stock", { params: filtros });
  return data;
}

// GET /stock/por-vencer?dias=7
export async function lotesPorVencer(dias = 7): Promise<{ dias: number; lotes: LotePorVencer[] }> {
  const { data } = await api.get<{ dias: number; lotes: LotePorVencer[] }>("/stock/por-vencer", { params: { dias } });
  return data;
}
