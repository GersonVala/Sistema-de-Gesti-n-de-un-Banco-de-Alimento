// editar y eliminar un registro, adentro de un menu "⋯": las acciones no le ganan al contenido de la tarjeta
// eliminar pide confirmacion (Popconfirm) antes de avisar
// el boton dice de quien son las acciones ("Acciones de Arroz"): el lector de pantalla no oye "Acciones" diez veces
// el Popconfirm lo abro yo (open) cuando se elige "Eliminar": el menu se cierra y la pregunta aparece sobre el "⋯"
import { useState } from "react";
import { Button, Dropdown, Popconfirm, type MenuProps } from "antd";
import { DeleteOutlined, EditOutlined, MoreOutlined } from "@ant-design/icons";

interface AccionesRegistroProps {
  nombre: string;
  preguntaBorrar: string;
  onEditar: () => void;
  // si devuelve una promesa, el boton de confirmar muestra el spinner hasta q termine
  onBorrar: () => void | Promise<void>;
}

// los iconos van ocultos para el lector de pantalla: si no, antd les pone su nombre en ingles y se oye "edit Editar"
const OPCIONES: MenuProps["items"] = [
  { key: "editar", label: "Editar", icon: <EditOutlined aria-hidden="true" /> },
  { key: "eliminar", label: "Eliminar", icon: <DeleteOutlined aria-hidden="true" />, danger: true },
];

export default function AccionesRegistro({ nombre, preguntaBorrar, onEditar, onBorrar }: AccionesRegistroProps) {
  const [confirmando, setConfirmando] = useState(false);

  const elegir: MenuProps["onClick"] = ({ key }) => {
    if (key === "editar") onEditar();
    else setConfirmando(true);
  };

  const confirmar = async () => {
    try {
      await onBorrar();
    } finally {
      setConfirmando(false);
    }
  };

  return (
    <Popconfirm
      open={confirmando}
      // solo se cierra desde aca (afuera o Cancelar): abrirlo es cosa del menu
      onOpenChange={(abierto) => !abierto && setConfirmando(false)}
      title={preguntaBorrar}
      description="Esta acción no se puede deshacer."
      okText="Sí, eliminar"
      cancelText="Cancelar"
      okButtonProps={{ danger: true }}
      onConfirm={confirmar}
      onCancel={() => setConfirmando(false)}
    >
      <Dropdown menu={{ items: OPCIONES, onClick: elegir }} trigger={["click"]} placement="bottomRight" destroyOnHidden>
        <Button type="text" icon={<MoreOutlined />} aria-label={`Acciones de ${nombre}`} />
      </Dropdown>
    </Popconfirm>
  );
}
