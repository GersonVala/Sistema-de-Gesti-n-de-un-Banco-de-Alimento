import { useState } from "react";
import { Alert, Button, Form, Input, Typography } from "antd";
import { LockOutlined, MailOutlined } from "@ant-design/icons";
import { Link, useLocation, useNavigate } from "react-router-dom";
import PantallaAcceso from "../components/PantallaAcceso";
import { useAuth } from "../hooks/useAuth";
import { mensajeDeError, type DatosLogin } from "../services/auth";
import { destinoAlIngresar } from "../utils/rutas";

// pantalla de login, va fuera del Layout (sin menu, pantalla completa)
export default function Login() {
  const navigate = useNavigate();
  // ingresar viene del contexto: llama al back, guarda el token y deja el usuario para toda la app
  const { ingresar } = useAuth();
  // otras pantallas me mandan datos en el state de la navegacion (asi no quedan en la URL):
  // el registro { registrado: true }, el contexto de auth { sesionVencida: true }
  // y RequireAuth { desde: "/donantes" } (a donde queria ir antes de q lo mandaran aca)
  const location = useLocation();
  const avisos = location.state as { registrado?: boolean; sesionVencida?: boolean } | null;
  // mientras se manda el formulario el boton muestra el spinner y no se puede apretar de nuevo
  const [enviando, setEnviando] = useState(false);
  // el error q devolvio el back (null = no hay error para mostrar)
  const [error, setError] = useState<string | null>(null);

  // onFinish SOLO se ejecuta si pasan todas las reglas de validacion
  const onFinish = async (valores: DatosLogin) => {
    setEnviando(true);
    setError(null);
    try {
      const usuario = await ingresar(valores);
      // vuelvo a donde queria ir, o al inicio de su rol. replace: "atras" no vuelve al login
      navigate(destinoAlIngresar(usuario.rol, location.state), { replace: true });
    } catch (e) {
      // ej "Credenciales inválidas" (401) o "No se pudo conectar con el servidor"
      setError(mensajeDeError(e));
    } finally {
      // finally = se ejecuta siempre, haya salido bien o mal
      setEnviando(false);
    }
  };

  return (
    <PantallaAcceso>
      {/* h1 xq es el titulo principal de la pagina. marginBottom: aca no hay bajada, asi q separo directo del form */}
      <Typography.Title level={1} className="login-titulo" style={{ marginBottom: 24 }}>
        Banco de Alimentos
      </Typography.Title>

      {/* aviso verde si recien se creo la cuenta. role status = el lector de pantalla lo lee solo */}
      {avisos?.registrado && (
        <Alert
          type="success"
          showIcon
          role="status"
          title="Tu cuenta se creó. Ingresá con tu email y contraseña."
          style={{ marginBottom: 20 }}
        />
      )}

      {/* aviso amarillo si me saco el sistema xq el token vencio (lo manda el AuthProvider) */}
      {avisos?.sesionVencida && (
        <Alert
          type="warning"
          showIcon
          role="status"
          title="Tu sesión venció. Ingresá de nuevo para seguir."
          style={{ marginBottom: 20 }}
        />
      )}

      {/* el error del back en rojo. role alert = el lector de pantalla lo lee apenas aparece */}
      {error && <Alert type="error" showIcon role="alert" title={error} style={{ marginBottom: 20 }} />}

      {/* layout vertical = label arriba del input. size large = inputs mas altos y comodos */}
      {/* variant filled = inputs con fondo suave en vez de borde, quedan mejor sobre el vidrio */}
      <Form<DatosLogin> layout="vertical" onFinish={onFinish} requiredMark={false} size="large" variant="filled">
        {/* name = como se llama el campo en los datos, rules = las validaciones */}
        {/* si falla una regla muestra el message en rojo abajo del input */}
        <Form.Item<DatosLogin>
          label="Email"
          name="email"
          rules={[
            { required: true, message: "Ingresá tu email" },
            { type: "email", message: "El email no es válido: revisá que tenga @ y dominio" },
          ]}
        >
          {/* autoComplete deja q el navegador sugiera el email guardado, spellCheck false para q no lo subraye en rojo */}
          <Input prefix={<MailOutlined />} placeholder="tu@email.com" autoComplete="email" spellCheck={false} />
        </Form.Item>

        <Form.Item<DatosLogin>
          label="Contraseña"
          name="password"
          rules={[
            { required: true, message: "Ingresá tu contraseña" },
            { min: 6, message: "Tiene que tener al menos 6 caracteres" },
          ]}
        >
          {/* Input.Password oculta lo q escribis y tiene el ojito para verla */}
          {/* current-password = el gestor de contraseñas del navegador puede autocompletarla */}
          <Input.Password prefix={<LockOutlined />} placeholder="Tu contraseña" autoComplete="current-password" />
        </Form.Item>

        {/* link a la pantalla para pedir una contraseña nueva (la restablece un coordinador) */}
        <p className="login-olvido">
          <Link to="/recuperar-contrasena">¿Olvidaste tu contraseña?</Link>
        </p>

        {/* marginBottom 0: es el ultimo elemento, sin esto queda un espacio de mas abajo del boton */}
        <Form.Item style={{ marginBottom: 0 }}>
          {/* htmlType submit = al tocarlo envia el form (y ahi se validan las reglas) */}
          {/* loading = spinner mientras se manda */}
          <Button type="primary" htmlType="submit" block loading={enviando}>
            Ingresar
          </Button>
        </Form.Item>
      </Form>

      {/* pie de la tarjeta: para quien todavia no tiene cuenta */}
      <p className="login-pie">
        ¿No tenés cuenta? <Link to="/registro">Creá una como voluntario</Link>
      </p>
    </PantallaAcceso>
  );
}
