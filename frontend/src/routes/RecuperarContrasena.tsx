import { useState } from "react";
import { Alert, Button, Form, Input, Typography } from "antd";
import { MailOutlined } from "@ant-design/icons";
import { Link } from "react-router-dom";
import PantallaAcceso from "../components/PantallaAcceso";
import { mensajeDeError, solicitarRestablecimiento } from "../services/auth";

interface FormRecuperar {
  email: string;
}

// pantalla para pedir una contraseña nueva. no hay mail automatico:
// la solicitud le llega a un coordinador y el le asigna una contraseña nueva a la persona
export default function RecuperarContrasena() {
  const [enviando, setEnviando] = useState(false);
  // el mensaje q devuelve el back. cuando llega, en vez del formulario muestro el aviso
  const [respuesta, setRespuesta] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const onFinish = async ({ email }: FormRecuperar) => {
    setEnviando(true);
    setError(null);
    try {
      setRespuesta(await solicitarRestablecimiento(email));
    } catch (e) {
      setError(mensajeDeError(e));
    } finally {
      setEnviando(false);
    }
  };

  return (
    <PantallaAcceso>
      <Typography.Title level={1} className="login-titulo">
        Recuperar acceso
      </Typography.Title>

      {respuesta ? (
        // el mensaje NO confirma si el email existe: asi nadie puede usar esta pantalla para averiguar q emails estan registrados
        // (mismo criterio q el "Credenciales inválidas" del login q enseña el profe)
        <Alert
          type="success"
          showIcon
          role="status"
          title="Solicitud enviada"
          description={respuesta}
        />
      ) : (
        <>
          <Typography.Paragraph type="secondary" className="login-bajada">
            Escribí el email de tu cuenta y le avisamos a un coordinador para que te asigne una contraseña nueva.
          </Typography.Paragraph>

          {error && <Alert type="error" showIcon role="alert" title={error} style={{ marginBottom: 20 }} />}

          <Form<FormRecuperar> layout="vertical" onFinish={onFinish} requiredMark={false} size="large" variant="filled">
            <Form.Item<FormRecuperar>
              label="Email"
              name="email"
              rules={[
                { required: true, message: "Ingresá tu email" },
                { type: "email", message: "El email no es válido: revisá que tenga @ y dominio" },
              ]}
            >
              <Input prefix={<MailOutlined />} placeholder="tu@email.com" autoComplete="email" spellCheck={false} />
            </Form.Item>

            <Form.Item style={{ marginBottom: 0 }}>
              <Button type="primary" htmlType="submit" block loading={enviando}>
                Enviar solicitud
              </Button>
            </Form.Item>
          </Form>
        </>
      )}

      <p className="login-pie">
        <Link to="/login">Volver a ingresar</Link>
      </p>
    </PantallaAcceso>
  );
}
