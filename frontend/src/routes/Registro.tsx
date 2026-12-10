import { useState } from "react";
import { Alert, Button, Form, Input, Typography } from "antd";
import { LockOutlined, MailOutlined, UserOutlined } from "@ant-design/icons";
import { Link, useNavigate } from "react-router-dom";
import PantallaAcceso from "../components/PantallaAcceso";
import { mensajeDeError, registrarUsuario, type DatosRegistro } from "../services/auth";

// lo q tiene el formulario: los datos del registro + repetir la contraseña
// (repetirPassword solo sirve para validar en el front, no se manda al back)
interface FormRegistro extends DatosRegistro {
  repetirPassword: string;
}

// pantalla para crear una cuenta nueva. va fuera del Layout, igual q el login
// toda cuenta creada aca es VOLUNTARIO: los coordinadores los da de alta la fundacion
export default function Registro() {
  const navigate = useNavigate();
  const [enviando, setEnviando] = useState(false);
  // el error q devolvio el back (ej el email ya esta registrado)
  const [error, setError] = useState<string | null>(null);

  // onFinish SOLO se ejecuta si pasan todas las reglas de validacion
  const onFinish = async ({ repetirPassword: _repetir, ...datos }: FormRegistro) => {
    // el destructuring saca repetirPassword y deja el resto en "datos" (lo q de verdad se manda)
    setEnviando(true);
    setError(null);
    try {
      await registrarUsuario(datos);
      // vuelvo al login avisandole q la cuenta se creo (el login lee este state y muestra el aviso verde)
      navigate("/login", { state: { registrado: true } });
    } catch (e) {
      setError(mensajeDeError(e));
    } finally {
      setEnviando(false);
    }
  };

  return (
    <PantallaAcceso>
      {/* marginBottom: aca no hay bajada, asi q separo directo del form (igual q en el login) */}
      <Typography.Title level={1} className="login-titulo" style={{ marginBottom: 24 }}>
        Crear cuenta
      </Typography.Title>

      {error && <Alert type="error" showIcon role="alert" title={error} style={{ marginBottom: 20 }} />}

      <Form<FormRegistro> layout="vertical" onFinish={onFinish} requiredMark={false} size="large" variant="filled">
        <Form.Item<FormRegistro>
          label="Nombre y apellido"
          name="nombre"
          rules={[
            // whitespace true = no acepta un nombre q sea solo espacios
            { required: true, whitespace: true, message: "Ingresá tu nombre y apellido" },
            { max: 80, message: "Puede tener hasta 80 caracteres" },
          ]}
        >
          <Input prefix={<UserOutlined />} placeholder="Ana Pérez" autoComplete="name" />
        </Form.Item>

        <Form.Item<FormRegistro>
          label="Email"
          name="email"
          rules={[
            { required: true, message: "Ingresá tu email" },
            { type: "email", message: "El email no es válido: revisá que tenga @ y dominio" },
          ]}
        >
          <Input prefix={<MailOutlined />} placeholder="tu@email.com" autoComplete="email" spellCheck={false} />
        </Form.Item>

        <Form.Item<FormRegistro>
          label="Contraseña"
          name="password"
          // extra = texto de ayuda gris abajo del input, asi la persona sabe la regla ANTES de equivocarse
          extra="Al menos 8 caracteres, con letras y números."
          rules={[
            { required: true, message: "Elegí una contraseña" },
            { min: 8, message: "Tiene que tener al menos 8 caracteres" },
            // pattern = expresion regular. (?=.*[A-Za-z]) pide una letra y (?=.*\d) un numero
            { pattern: /^(?=.*[A-Za-z])(?=.*\d).+$/, message: "Tiene que tener al menos una letra y un número" },
          ]}
        >
          {/* new-password = el navegador ofrece generar una contraseña segura */}
          <Input.Password prefix={<LockOutlined />} placeholder="Elegí una contraseña" autoComplete="new-password" />
        </Form.Item>

        <Form.Item<FormRegistro>
          label="Repetí la contraseña"
          name="repetirPassword"
          // dependencies = si cambia "password", vuelve a validar este campo
          dependencies={["password"]}
          rules={[
            { required: true, message: "Repetí la contraseña" },
            // validador propio: getFieldValue lee lo q hay en otro campo del form
            ({ getFieldValue }) => ({
              validator(_regla, valor) {
                if (!valor || getFieldValue("password") === valor) return Promise.resolve();
                return Promise.reject(new Error("Las contraseñas no coinciden"));
              },
            }),
          ]}
        >
          <Input.Password prefix={<LockOutlined />} placeholder="La misma contraseña" autoComplete="new-password" />
        </Form.Item>

        <Form.Item style={{ marginBottom: 0 }}>
          <Button type="primary" htmlType="submit" block loading={enviando}>
            Crear cuenta
          </Button>
        </Form.Item>
      </Form>

      <p className="login-pie">
        ¿Ya tenés cuenta? <Link to="/login">Ingresá</Link>
      </p>
    </PantallaAcceso>
  );
}
