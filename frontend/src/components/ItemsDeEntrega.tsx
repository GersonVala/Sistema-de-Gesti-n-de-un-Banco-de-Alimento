// lo q se lleva UNA entrega (cuanto de cada lote): se pide al back recien cuando se despliega la fila
import { useEffect, useState } from "react";
import { Alert, Table } from "antd";
import type { TableColumnsType } from "antd";
import { mensajeDeError } from "../services/auth";
import { obtenerEntrega, type ItemEntrega } from "../services/entregas";
import { formatearCantidad } from "../services/productos";
import { formatearFecha } from "../utils/fechas";

const COLUMNAS: TableColumnsType<ItemEntrega> = [
  { title: "Producto", key: "producto", render: (_, item) => item.lote.producto.nombre },
  { title: "Cantidad", key: "cantidad", render: (_, item) => formatearCantidad(item.cantidad, item.lote.producto.unidadMedida) },
  // de q lote sale (el back usa primero el q vence antes)
  { title: "Vence el lote", key: "vence", render: (_, item) => formatearFecha(item.lote.fechaVencimiento) },
];

export default function ItemsDeEntrega({ id }: { id: string }) {
  const [items, setItems] = useState<ItemEntrega[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    obtenerEntrega(id)
      .then((entrega) => setItems(entrega.items))
      .catch((e: unknown) => setError(mensajeDeError(e)));
  }, [id]);

  if (error) return <Alert type="error" showIcon title={error} />;

  // los items no tienen _id (en el back son subdocumentos sin id): el lote sirve de key
  return (
    <Table
      rowKey={(item) => item.lote._id}
      size="small"
      columns={COLUMNAS}
      dataSource={items ?? []}
      loading={items === null}
      pagination={false}
    />
  );
}
