// el formulario para crear o editar un donante, adentro de un modal
// si recibe un donante es para editarlo (arranca con sus datos), si no, es uno nuevo
import { useState } from "react";
import { Alert, Form, Input, Modal, Select } from "antd";
import { mensajeDeError } from "../services/auth";
import { actualizarDonante, crearDonante, OPCIONES_TIPO_DONANTE, type DatosDonante, type Donante } from "../services/donantes";

interface FormularioDonanteProps {
  donante?: Donante;
  onCerrar: () => void;
  // avisa q se guardo, para q el listado se recargue
  onGuardado: () => void;
}

// saca los espacios de mas y los opcionales vacios ("" -> no se manda)
// asi el back no guarda un email "" y, al editar, borrar el campo de verdad lo borra
function limpiar({ nombre, tipo, email, telefono }: DatosDonante): DatosDonante {
  return {
    nombre: nombre.trim(),
    tipo,
    ...(email?.trim() ? { email: email.trim() } : {}),
    ...(telefono?.trim() ? { telefono: telefono.trim() } : {}),
  };
}

export default function FormularioDonante({ donante, onCerrar, onGuardado }: FormularioDonanteProps) {
  // useForm = una "manija" para manejar el form desde afuera (lo uso para enviarlo desde el boton del modal)
  const [form] = Form.useForm<DatosDonante>();
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onFinish = async (valores: DatosDonante) => {
    setGuardando(true);
    setError(null);
    try {
      const datos = limpiar(valores);
      if (donante) {
        await actualizarDonante(donante._id, datos);
      } else {
        await crearDonante(datos);
      }
      onGuardado();
    } catch (e) {
      setError(mensajeDeError(e));
    } finally {
      setGuardando(false);
    }
  };

  return (
    // la pantalla lo dibuja solo cuando esta abierto, por eso open siempre es true
    // onOk = el boton "Guardar" del pie: envia el form (y ahi se validan las reglas)
    <Modal
      open
      title={donante ? "Editar donante" : "Nuevo donante"}
      okText="Guardar"
      cancelText="Cancelar"
      confirmLoading={guardando}
      onOk={() => form.submit()}
      onCancel={onCerrar}
    >
      {error && <Alert type="error" showIcon role="alert" title={error} style={{ marginBottom: 16 }} />}

      {/* initialValues = con q datos arranca: los del donante si es edicion, vacio si es nuevo */}
      <Form<DatosDonante> form={form} layout="vertical" requiredMark={false} initialValues={donante} onFinish={onFinish}>
        <Form.Item<DatosDonante>
          label="Nombre"
          name="nombre"
          rules={[
            { required: true, whitespace: true, message: "Ingresá el nombre" },
            { max: 100, message: "Puede tener hasta 100 caracteres" },
          ]}
        >
          <Input placeholder="Supermercado Día o Juan Gómez" />
        </Form.Item>

        <Form.Item<DatosDonante> label="Tipo" name="tipo" rules={[{ required: true, message: "Elegí el tipo" }]}>
          <Select placeholder="Empresa o particular" options={OPCIONES_TIPO_DONANTE} />
        </Form.Item>

        <Form.Item<DatosDonante>
          label="Email"
          name="email"
          extra="Opcional"
          rules={[{ type: "email", message: "El email no es válido: revisá que tenga @ y dominio" }]}
        >
          <Input placeholder="contacto@empresa.com" autoComplete="off" spellCheck={false} />
        </Form.Item>

        <Form.Item<DatosDonante>
          label="Teléfono"
          name="telefono"
          extra="Opcional"
          // misma regla q el back: numeros, espacios, guiones, parentesis y +, de 6 a 20 caracteres
          rules={[{ pattern: /^[\d\s()+-]{6,20}$/, message: "El teléfono no es válido: usá números, espacios o guiones" }]}
          style={{ marginBottom: 0 }}
        >
          <Input placeholder="11 4567-8901" inputMode="tel" />
        </Form.Item>
      </Form>
    </Modal>
  );
}
