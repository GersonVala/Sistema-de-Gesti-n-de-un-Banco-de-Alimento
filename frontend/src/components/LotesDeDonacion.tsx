// los lotes de UNA donacion: se piden al back recien cuando se despliega la fila del listado
import { useEffect, useState } from "react";
import { Alert, Table } from "antd";
import type { TableColumnsType } from "antd";
import TagVencimiento from "./TagVencimiento";
import { mensajeDeError } from "../services/auth";
import { obtenerDonacion, type LoteDonacion } from "../services/donaciones";
import { formatearCantidad } from "../services/productos";
import { formatearFecha } from "../utils/fechas";

const COLUMNAS: TableColumnsType<LoteDonacion> = [
  { title: "Producto", key: "producto", render: (_, lote) => lote.producto.nombre },
  { title: "Donado", key: "cantidad", render: (_, lote) => formatearCantidad(lote.cantidad, lote.producto.unidadMedida) },
  {
    title: "Disponible",
    key: "disponible",
    render: (_, lote) => formatearCantidad(lote.cantidadDisponible, lote.producto.unidadMedida),
  },
  { title: "Vence", dataIndex: "fechaVencimiento", render: (fecha: string) => formatearFecha(fecha) },
  {
    title: "Estado",
    key: "estado",
    render: (_, lote) => <TagVencimiento fecha={lote.fechaVencimiento} entregado={lote.cantidadDisponible === 0} />,
  },
];

export default function LotesDeDonacion({ id }: { id: string }) {
  const [lotes, setLotes] = useState<LoteDonacion[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    obtenerDonacion(id)
      .then((donacion) => setLotes(donacion.lotes))
      .catch((e: unknown) => setError(mensajeDeError(e)));
  }, [id]);

  if (error) return <Alert type="error" showIcon role="alert" title={error} />;

  return (
    <Table
      rowKey="_id"
      size="small"
      columns={COLUMNAS}
      dataSource={lotes ?? []}
      loading={lotes === null}
      pagination={false}
    />
  );
}
