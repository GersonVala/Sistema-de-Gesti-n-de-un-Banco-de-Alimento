// el formulario para crear o editar un producto, adentro de un modal (mismo patron q los otros formularios)
import { useState } from "react";
import { Alert, Form, Input, Modal, Select } from "antd";
import { mensajeDeError } from "../services/auth";
import {
  actualizarProducto,
  crearProducto,
  OPCIONES_CATEGORIA,
  OPCIONES_UNIDAD_MEDIDA,
  type DatosProducto,
  type Producto,
} from "../services/productos";

interface FormularioProductoProps {
  producto?: Producto;
  onCerrar: () => void;
  onGuardado: () => void;
}

export default function FormularioProducto({ producto, onCerrar, onGuardado }: FormularioProductoProps) {
  const [form] = Form.useForm<DatosProducto>();
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onFinish = async (valores: DatosProducto) => {
    setGuardando(true);
    setError(null);
    try {
      const datos = { ...valores, nombre: valores.nombre.trim() };
      if (producto) {
        await actualizarProducto(producto._id, datos);
      } else {
        await crearProducto(datos);
      }
      onGuardado();
    } catch (e) {
      // ej 409 "Ya existe un registro con ese nombre" (el back no distingue mayusculas ni tildes)
      setError(mensajeDeError(e));
    } finally {
      setGuardando(false);
    }
  };

  return (
    <Modal
      open
      title={producto ? "Editar producto" : "Nuevo producto"}
      okText="Guardar"
      cancelText="Cancelar"
      confirmLoading={guardando}
      onOk={() => form.submit()}
      onCancel={onCerrar}
    >
      {error && <Alert type="error" showIcon role="alert" title={error} style={{ marginBottom: 16 }} />}

      <Form<DatosProducto> form={form} layout="vertical" requiredMark={false} initialValues={producto} onFinish={onFinish}>
        <Form.Item<DatosProducto>
          label="Nombre"
          name="nombre"
          rules={[
            { required: true, whitespace: true, message: "Ingresá el nombre" },
            { max: 80, message: "Puede tener hasta 80 caracteres" },
          ]}
        >
          <Input placeholder="Arroz largo fino" />
        </Form.Item>

        <Form.Item<DatosProducto> label="Categoría" name="categoria" rules={[{ required: true, message: "Elegí la categoría" }]}>
          <Select placeholder="Elegí una categoría" options={OPCIONES_CATEGORIA} />
        </Form.Item>

        <Form.Item<DatosProducto>
          label="Unidad de medida"
          name="unidadMedida"
          // la unidad define como se cuenta el stock de este producto (kilos, litros o unidades)
          extra="Es la unidad en la que se va a contar el stock de este producto."
          rules={[{ required: true, message: "Elegí la unidad de medida" }]}
          style={{ marginBottom: 0 }}
        >
          <Select placeholder="Kilos, litros o unidades" options={OPCIONES_UNIDAD_MEDIDA} />
        </Form.Item>
      </Form>
    </Modal>
  );
}
