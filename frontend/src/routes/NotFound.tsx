import { Button, Result } from "antd";
import { useNavigate } from "react-router-dom";
import Ilustracion from "../components/Ilustracion";

// pagina 404, se muestra cuando la ruta no existe (el path="*" de App.tsx)
export default function NotFound() {
  const navigate = useNavigate();

  return (
    <Result
      status="404"
      // en vez del dibujo de antd, la caja vacia de las tablas: mismo trazo q el resto de la app
      icon={<Ilustracion nombre="vacio" ancho={200} animada />}
      title="404"
      subTitle="La página que buscás no existe."
      extra={
        // "/" lleva al inicio de cada rol (el panel es solo del coordinador)
        <Button type="primary" onClick={() => navigate("/")}>
          Volver al inicio
        </Button>
      }
    />
  );
}
