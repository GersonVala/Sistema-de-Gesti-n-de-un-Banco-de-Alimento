// el resumen del panel del coordinador: un solo pedido al back trae todo
import { api } from "./api";
import type { EstadoEntrega } from "./entregas";
import type { CategoriaProducto } from "./productos";
import type { LotePorVencer, StockProducto } from "./stock";

// una entrega pendiente, con su organizacion (sin los items: eso esta en la pantalla de entregas)
export interface EntregaProxima {
  _id: string;
  organizacion: { _id: string; nombre: string };
  fecha: string;
  estado: EstadoEntrega;
}

// todo lo q muestra el panel (lo q pide la consigna, mas lo q el coordinador tiene q atender)
export interface ResumenPanel {
  productosConStock: number;
  donacionesDelMes: number;
  entregasPendientes: number;
  solicitudesPendientes: number;
  proximasEntregas: EntregaProxima[];
  lotesPorVencer: LotePorVencer[];
  // los ultimos 6 meses ("AAAA-MM"), del mas viejo al actual: donaciones recibidas y entregas hechas
  porMes: { mes: string; donaciones: number; entregas: number }[];
  // las 5 organizaciones q mas entregas recibieron en esos 6 meses, de mayor a menor
  organizacionesConMasEntregas: { nombre: string; entregas: number }[];
  // cuantos productos tienen algo para entregar en cada categoria (todas, las vacias en 0)
  productosPorCategoria: { categoria: CategoriaProducto; productos: number }[];
  // el stock disponible: los primeros 10 productos por nombre (el mismo calculo q la pantalla de stock) y cuantos hay en total
  stock: { productos: StockProducto[]; total: number };
}

export async function obtenerResumenPanel(): Promise<ResumenPanel> {
  const { data } = await api.get<{ resumen: ResumenPanel }>("/panel");
  return data.resumen;
}
