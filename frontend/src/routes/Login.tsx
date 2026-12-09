import { useState } from "react";
import { Alert, Button, Form, Input, Typography } from "antd";
import { LockOutlined, MailOutlined } from "@ant-design/icons";
import { Link, useLocation, useNavigate } from "react-router-dom";
import PantallaAcceso from "../components/PantallaAcceso";
import { iniciarSesion, type DatosLogin } from "../services/auth";

// pantalla de login, va fuera del Layout (sin menu, pantalla completa)
export default function Login() {
  const navigate = useNavigate();
  // si vengo del registro, el registro me manda { registrado: true } en el state de la navegacion
  // (asi muestro el aviso de "cuenta creada" sin q quede en la URL)
  const location = useLocation();
  const vengoDelRegistro = (location.state as { registrado?: boolean } | null)?.registrado === true;
  // mientras se manda el formulario el boton muestra el spinner y no se puede apretar de nuevo
  const [enviando, setEnviando] = useState(false);

  // onFinish SOLO se ejecuta si pasan todas las reglas de validacion
  // LOGIN SIMULADO: iniciarSesion todavia no llama a la api, por ahora entra directo al panel
  const onFinish = async (valores: DatosLogin) => {
    setEnviando(true);
    try {
      await iniciarSesion(valores);
      navigate("/panel");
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
      {vengoDelRegistro && (
        <Alert
          type="success"
          showIcon
          role="status"
          title="Tu cuenta se creó. Ingresá con tu email y contraseña."
          style={{ marginBottom: 20 }}
        />
      )}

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
