// editar y borrar un registro, con la pregunta antes de borrar
// antes estaba copiado igual en donantes, organizaciones y productos: ahora se escribe una sola vez
// son botones de icono (asi no le ganan al contenido de la tarjeta): el tooltip dice q hacen al pasar el mouse
// y el aria-label se lo dice al lector de pantalla
import { Button, Popconfirm, Space, Tooltip } from "antd";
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
    <Space size={4}>
      <Tooltip title="Editar">
        <Button type="text" icon={<EditOutlined />} aria-label={`Editar ${nombre}`} onClick={onEditar} />
      </Tooltip>
      <Popconfirm
        title={preguntaBorrar}
        description="Esta acción no se puede deshacer."
        okText="Sí, borrar"
        cancelText="Cancelar"
        okButtonProps={{ danger: true }}
        onConfirm={onBorrar}
      >
        <Tooltip title="Borrar">
          <Button type="text" danger icon={<DeleteOutlined />} aria-label={`Borrar ${nombre}`} />
        </Tooltip>
      </Popconfirm>
    </Space>
  );
}
