// el modal para asignarle una contraseña nueva a quien la pidio (el coordinador se la pasa en persona)
import { useState } from "react";
import { Alert, Form, Input, Modal, Typography } from "antd";
import { mensajeDeError } from "../services/auth";
import { resolverSolicitud, type Solicitud } from "../services/solicitudes";

interface Valores {
  password: string;
  repetida: string;
}

interface FormularioContraseniaProps {
  solicitud: Solicitud & { usuario: NonNullable<Solicitud["usuario"]> };
  onCerrar: () => void;
  onGuardado: () => void;
}

export default function FormularioContrasenia({ solicitud, onCerrar, onGuardado }: FormularioContraseniaProps) {
  const [form] = Form.useForm<Valores>();
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onFinish = async ({ password }: Valores) => {
    setGuardando(true);
    setError(null);
    try {
      await resolverSolicitud(solicitud._id, password);
      onGuardado();
    } catch (e) {
      // ej 409: otro coordinador ya la resolvio
      setError(mensajeDeError(e));
    } finally {
      setGuardando(false);
    }
  };

  return (
    <Modal
      open
      title="Asignar contraseña"
      okText="Guardar"
      cancelText="Cancelar"
      confirmLoading={guardando}
      onOk={() => form.submit()}
      onCancel={onCerrar}
    >
      <Typography.Paragraph>
        Para {solicitud.usuario.nombre} ({solicitud.usuario.email}). Después pasásela en persona.
      </Typography.Paragraph>
      {error && <Alert type="error" showIcon role="alert" title={error} style={{ marginBottom: 16 }} />}

      <Form<Valores> form={form} layout="vertical" requiredMark={false} onFinish={onFinish}>
        {/* la misma regla q el back (y q el registro): 8 caracteres como minimo */}
        <Form.Item
          label="Contraseña nueva"
          name="password"
          rules={[
            { required: true, message: "Ingresá la contraseña" },
            { min: 8, message: "Tiene que tener al menos 8 caracteres" },
          ]}
        >
          <Input.Password autoComplete="new-password" />
        </Form.Item>
        <Form.Item
          label="Repetí la contraseña"
          name="repetida"
          dependencies={["password"]}
          rules={[
            { required: true, message: "Repetí la contraseña" },
            ({ getFieldValue }) => ({
              validator: async (_, valor?: string) => {
                if (valor && valor !== getFieldValue("password")) throw new Error("Las contraseñas no coinciden");
              },
            }),
          ]}
        >
          <Input.Password autoComplete="new-password" />
        </Form.Item>
      </Form>
    </Modal>
  );
}
