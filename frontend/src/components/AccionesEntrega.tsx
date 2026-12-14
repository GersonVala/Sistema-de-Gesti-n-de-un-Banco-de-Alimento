// las acciones de una entrega pendiente:
// - "Marcar entregada" a la vista (es lo q se hace casi siempre)
// - "Cancelar entrega" adentro del menu "⋯" (es la menos comun y la q no tiene vuelta)
// las dos piden confirmacion antes de avisarle al back
import { useState } from "react";
import { Button, Dropdown, Popconfirm, Space } from "antd";
import type { MenuProps } from "antd";
import { CheckOutlined, CloseOutlined, MoreOutlined } from "@ant-design/icons";

interface AccionesEntregaProps {
  // la organizacion, para el nombre de los botones ("Marcar entregada a ...")
  nombre: string;
  onEntregada: () => Promise<void>;
  onCancelar: () => Promise<void>;
}

const OPCIONES: MenuProps["items"] = [
  { key: "cancelar", label: "Cancelar entrega", icon: <CloseOutlined aria-hidden="true" />, danger: true },
];

export default function AccionesEntrega({ nombre, onEntregada, onCancelar }: AccionesEntregaProps) {
  // la confirmacion de cancelar la abro yo al elegir la opcion del menu
  const [confirmando, setConfirmando] = useState(false);

  const cancelar = async () => {
    try {
      await onCancelar();
    } finally {
      setConfirmando(false);
    }
  };

  return (
    <Space size={4}>
      <Popconfirm title="¿Marcar como entregada?" okText="Sí, marcar entregada" cancelText="No" onConfirm={onEntregada}>
        <Button type="primary" size="small" icon={<CheckOutlined />} aria-label={`Marcar entregada a ${nombre}`}>
          Marcar entregada
        </Button>
      </Popconfirm>
      <Popconfirm
        open={confirmando}
        onOpenChange={(abierto) => !abierto && setConfirmando(false)}
        title="¿Cancelar la entrega?"
        description="Lo reservado vuelve al stock."
        okText="Sí, cancelar"
        cancelText="No"
        okButtonProps={{ danger: true }}
        onConfirm={cancelar}
        onCancel={() => setConfirmando(false)}
      >
        <Dropdown menu={{ items: OPCIONES, onClick: () => setConfirmando(true) }} trigger={["click"]} placement="bottomRight" destroyOnHidden>
          <Button type="text" size="small" icon={<MoreOutlined />} aria-label={`Más acciones de ${nombre}`} />
        </Dropdown>
      </Popconfirm>
    </Space>
  );
}
