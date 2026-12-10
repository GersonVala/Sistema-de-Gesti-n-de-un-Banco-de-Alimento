// cuanto falta para q venza algo, con la urgencia en el color (y siempre en el texto)
// vencido: rojo solido con icono. hoy o mañana: rojo suave. hasta 7 dias: naranja.
// hasta un mes: etiqueta gris. mas de un mes: texto gris, ni siquiera etiqueta (no es algo para mirar)
import { Tag, Typography } from "antd";
import { ExclamationCircleOutlined } from "@ant-design/icons";
import { diasHasta, textoVencimiento } from "../utils/fechas";

interface TagVencimientoProps {
  fecha: string | null;
  // si ya se entrego todo el lote, no importa cuando vence
  entregado?: boolean;
}

export default function TagVencimiento({ fecha, entregado = false }: TagVencimientoProps) {
  if (entregado) return <Tag>Entregado</Tag>;
  if (!fecha) return <Typography.Text type="secondary">-</Typography.Text>;
  const dias = diasHasta(fecha);
  const texto = textoVencimiento(dias);
  if (dias < 0)
    return (
      <Tag color="red" variant="solid" icon={<ExclamationCircleOutlined />}>
        {texto}
      </Tag>
    );
  if (dias <= 1) return <Tag color="red">{texto}</Tag>;
  if (dias <= 7) return <Tag color="orange">{texto}</Tag>;
  if (dias <= 30) return <Tag>{texto}</Tag>;
  return <Typography.Text type="secondary">{texto}</Typography.Text>;
}
