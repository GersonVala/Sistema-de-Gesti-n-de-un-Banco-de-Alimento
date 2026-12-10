// cuanto falta para q venza algo, con la urgencia en el color (y siempre en el texto)
// vencido: rojo solido con icono. hoy o mañana: rojo suave. hasta 7 dias: naranja.
// hasta un mes: gris. mas de un mes: texto gris, ni siquiera etiqueta (no es algo para mirar)
import { Typography } from "antd";
import { ExclamationCircleOutlined } from "@ant-design/icons";
import { diasHasta, textoVencimiento } from "../utils/fechas";
import Etiqueta from "./Etiqueta";

interface TagVencimientoProps {
  fecha: string | null;
  // si ya se entrego todo el lote, no importa cuando vence
  entregado?: boolean;
}

export default function TagVencimiento({ fecha, entregado = false }: TagVencimientoProps) {
  if (entregado) return <Etiqueta tono="gris">Entregado</Etiqueta>;
  if (!fecha) return <Typography.Text type="secondary">-</Typography.Text>;
  const dias = diasHasta(fecha);
  const texto = textoVencimiento(dias);
  if (dias < 0)
    return (
      <Etiqueta tono="rojoFuerte" icono={<ExclamationCircleOutlined />}>
        {texto}
      </Etiqueta>
    );
  if (dias <= 1) return <Etiqueta tono="rojo">{texto}</Etiqueta>;
  if (dias <= 7) return <Etiqueta tono="naranja">{texto}</Etiqueta>;
  if (dias <= 30) return <Etiqueta tono="gris">{texto}</Etiqueta>;
  return <Typography.Text type="secondary">{texto}</Typography.Text>;
}
