// el formulario para dar de alta o editar un usuario, adentro de un modal (mismo patron q FormularioOrganizacion)
// en el alta se elige la contraseña inicial; al editar no aparece (se cambia con las solicitudes de restablecimiento)
import { useState } from "react";
import { Alert, Form, Input, Modal, Radio } from "antd";
import { LockOutlined } from "@ant-design/icons";
import { mensajeDeError, ROL, type Usuario } from "../services/auth";
import { actualizarUsuario, crearUsuario, OPCIONES_ROL, type DatosAltaUsuario } from "../services/usuarios";

interface FormularioUsuarioProps {
  // si viene, se edita ese usuario; si no, es un alta
  usuario?: Usuario;
  // quien tiene la sesion: no se puede cambiar su propio rol
  idPropio?: string;
  onCerrar: () => void;
  onGuardado: (usuario: { nombre: string }) => void;
}

export default function FormularioUsuario({ usuario, idPropio, onCerrar, onGuardado }: FormularioUsuarioProps) {
  const [form] = Form.useForm<DatosAltaUsuario>();
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const esUnoMismo = usuario !== undefined && usuario._id === idPropio;

  const onFinish = async ({ nombre, email, password, rol }: DatosAltaUsuario) => {
    setGuardando(true);
    setError(null);
    try {
      const datos = { nombre: nombre.trim(), email: email.trim(), rol };
      if (usuario) {
        await actualizarUsuario(usuario._id, datos);
      } else {
        await crearUsuario({ ...datos, password });
      }
      onGuardado(datos);
    } catch (e) {
      // ej 409: "Ya existe un registro con ese email" o "Tiene que quedar al menos un coordinador"
      setError(mensajeDeError(e));
    } finally {
      setGuardando(false);
    }
  };

  return (
    <Modal
      open
      title={usuario ? "Editar usuario" : "Nuevo usuario"}
      okText="Guardar"
      cancelText="Cancelar"
      confirmLoading={guardando}
      onOk={() => form.submit()}
      onCancel={onCerrar}
    >
      {error && <Alert type="error" showIcon role="alert" title={error} style={{ marginBottom: 16 }} />}

      <Form<DatosAltaUsuario>
        form={form}
        layout="vertical"
        requiredMark={false}
        // el alta arranca como voluntario: es lo mas comun, y dar permisos de coordinador tiene q ser a proposito
        initialValues={usuario ?? { rol: ROL.VOLUNTARIO }}
        onFinish={onFinish}
      >
        <Form.Item<DatosAltaUsuario>
          label="Nombre"
          name="nombre"
          rules={[
            { required: true, whitespace: true, message: "Ingresá el nombre" },
            { max: 100, message: "Puede tener hasta 100 caracteres" },
          ]}
        >
          <Input placeholder="Marta Ríos" autoComplete="off" />
        </Form.Item>

        <Form.Item<DatosAltaUsuario>
          label="Email"
          name="email"
          rules={[
            { required: true, message: "Ingresá el email" },
            { type: "email", message: "El email no es válido" },
          ]}
        >
          <Input placeholder="marta@mail.com" inputMode="email" autoComplete="off" />
        </Form.Item>

        {!usuario && (
          <Form.Item<DatosAltaUsuario>
            label="Contraseña"
            name="password"
            extra="Al menos 8 caracteres, con letras y números. Pasásela a la persona en persona."
            // las mismas reglas q el registro (y el back las vuelve a revisar)
            rules={[
              { required: true, message: "Elegí una contraseña" },
              { min: 8, message: "Tiene que tener al menos 8 caracteres" },
              { pattern: /^(?=.*[A-Za-z])(?=.*\d).+$/, message: "Tiene que tener al menos una letra y un número" },
            ]}
          >
            {/* new-password = el navegador no completa la contraseña de quien esta usando la sesion */}
            <Input.Password prefix={<LockOutlined />} autoComplete="new-password" />
          </Form.Item>
        )}

        {/* dos opciones a la vista: un Radio se lee de un vistazo, un Select esconde las opciones */}
        <Form.Item<DatosAltaUsuario>
          label="Rol"
          name="rol"
          extra={esUnoMismo ? "No podés cambiar tu propio rol." : "El coordinador puede administrar todo, incluidos los usuarios."}
          style={{ marginBottom: 0 }}
        >
          <Radio.Group options={OPCIONES_ROL} disabled={esUnoMismo} />
        </Form.Item>
      </Form>
    </Modal>
  );
}
