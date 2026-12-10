// el formulario para crear o editar una organizacion, adentro de un modal (mismo patron q FormularioDonante)
import { useState } from "react";
import { Alert, Form, Input, InputNumber, Modal } from "antd";
import { mensajeDeError } from "../services/auth";
import {
  actualizarOrganizacion,
  crearOrganizacion,
  type DatosOrganizacion,
  type Organizacion,
} from "../services/organizaciones";

interface FormularioOrganizacionProps {
  organizacion?: Organizacion;
  onCerrar: () => void;
  onGuardado: () => void;
}

// saca los espacios de mas y no manda el telefono si quedo vacio (al editar, vaciarlo lo borra)
function limpiar({ nombre, direccion, telefono, personasAsistidas }: DatosOrganizacion): DatosOrganizacion {
  return {
    nombre: nombre.trim(),
    direccion: direccion.trim(),
    ...(telefono?.trim() ? { telefono: telefono.trim() } : {}),
    personasAsistidas,
  };
}

export default function FormularioOrganizacion({ organizacion, onCerrar, onGuardado }: FormularioOrganizacionProps) {
  const [form] = Form.useForm<DatosOrganizacion>();
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onFinish = async (valores: DatosOrganizacion) => {
    setGuardando(true);
    setError(null);
    try {
      const datos = limpiar(valores);
      if (organizacion) {
        await actualizarOrganizacion(organizacion._id, datos);
      } else {
        await crearOrganizacion(datos);
      }
      onGuardado();
    } catch (e) {
      setError(mensajeDeError(e));
    } finally {
      setGuardando(false);
    }
  };

  return (
    <Modal
      open
      title={organizacion ? "Editar organización" : "Nueva organización"}
      okText="Guardar"
      cancelText="Cancelar"
      confirmLoading={guardando}
      onOk={() => form.submit()}
      onCancel={onCerrar}
    >
      {error && <Alert type="error" showIcon role="alert" title={error} style={{ marginBottom: 16 }} />}

      <Form<DatosOrganizacion>
        form={form}
        layout="vertical"
        requiredMark={false}
        initialValues={organizacion}
        onFinish={onFinish}
      >
        <Form.Item<DatosOrganizacion>
          label="Nombre"
          name="nombre"
          rules={[
            { required: true, whitespace: true, message: "Ingresá el nombre" },
            { max: 100, message: "Puede tener hasta 100 caracteres" },
          ]}
        >
          <Input placeholder="Comedor Los Pibes" />
        </Form.Item>

        <Form.Item<DatosOrganizacion>
          label="Dirección"
          name="direccion"
          rules={[
            { required: true, whitespace: true, message: "Ingresá la dirección" },
            { max: 150, message: "Puede tener hasta 150 caracteres" },
          ]}
        >
          <Input placeholder="Av. Siempre Viva 742" />
        </Form.Item>

        <Form.Item<DatosOrganizacion>
          label="Teléfono"
          name="telefono"
          extra="Opcional"
          rules={[{ pattern: /^[\d\s()+-]{6,20}$/, message: "El teléfono no es válido: usá números, espacios o guiones" }]}
        >
          <Input placeholder="11 4567-8901" inputMode="tel" />
        </Form.Item>

        {/* InputNumber = solo acepta numeros. precision 0 = sin decimales (son personas) */}
        <Form.Item<DatosOrganizacion>
          label="Personas asistidas"
          name="personasAsistidas"
          rules={[
            { required: true, message: "Ingresá a cuántas personas asiste" },
            { type: "integer", min: 1, message: "Tiene que ser un número entero, de 1 para arriba" },
          ]}
          style={{ marginBottom: 0 }}
        >
          <InputNumber min={1} precision={0} placeholder="120" style={{ width: "100%" }} />
        </Form.Item>
      </Form>
    </Modal>
  );
}
