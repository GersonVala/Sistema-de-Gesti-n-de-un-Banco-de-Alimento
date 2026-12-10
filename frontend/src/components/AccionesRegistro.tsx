// editar y borrar un registro, con la pregunta antes de borrar
// antes estaba copiado igual en donantes, organizaciones y productos: ahora se escribe una sola vez
import { Button, Popconfirm, Space } from "antd";
import { DeleteOutlined, EditOutlined } from "@ant-design/icons";

interface AccionesRegistroProps {
  // para los aria-label: el lector de pantalla dice "Editar Arroz" y no "Editar" diez veces
  nombre: string;
  preguntaBorrar: string;
  onEditar: () => void;
  // si devuelve una promesa, el boton de confirmar muestra el spinner hasta q termine
  onBorrar: () => void | Promise<void>;
}

export default function AccionesRegistro({ nombre, preguntaBorrar, onEditar, onBorrar }: AccionesRegistroProps) {
  return (
    <Space>
      <Button size="small" icon={<EditOutlined />} aria-label={`Editar ${nombre}`} onClick={onEditar}>
        Editar
      </Button>
      <Popconfirm
        title={preguntaBorrar}
        description="Esta acción no se puede deshacer."
        okText="Sí, borrar"
        cancelText="Cancelar"
        okButtonProps={{ danger: true }}
        onConfirm={onBorrar}
      >
        <Button size="small" danger icon={<DeleteOutlined />} aria-label={`Borrar ${nombre}`}>
          Borrar
        </Button>
      </Popconfirm>
    </Space>
  );
}
