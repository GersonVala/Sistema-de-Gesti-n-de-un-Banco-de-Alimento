// cuanto falta para q venza algo, con un color segun la urgencia
// rojo: vencido o vence en 3 dias o menos. naranja: en una semana. verde: hay tiempo
import { Tag, Typography } from "antd";
import { diasHasta } from "../utils/fechas";

function texto(dias: number): string {
  if (dias < 0) return "Vencido";
  if (dias === 0) return "Vence hoy";
  if (dias === 1) return "Vence mañana";
  return `Vence en ${dias} días`;
}

interface TagVencimientoProps {
  fecha: string | null;
  // si ya se entrego todo el lote, no importa cuando vence
  entregado?: boolean;
}

export default function TagVencimiento({ fecha, entregado = false }: TagVencimientoProps) {
  if (entregado) return <Tag>Entregado</Tag>;
  if (!fecha) return <Typography.Text type="secondary">-</Typography.Text>;
  const dias = diasHasta(fecha);
  const color = dias <= 3 ? "red" : dias <= 7 ? "orange" : "green";
  return <Tag color={color}>{texto(dias)}</Tag>;
}
