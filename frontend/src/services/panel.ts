// el resumen del panel del coordinador: un solo pedido al back trae todo
import { api } from "./api";
import type { EstadoEntrega } from "./entregas";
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
  stock: StockProducto[];
}

export async function obtenerResumenPanel(): Promise<ResumenPanel> {
  const { data } = await api.get<{ resumen: ResumenPanel }>("/panel");
  return data.resumen;
}
