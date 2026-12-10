// "guardia" por rol: si el rol de la persona no esta en la lista, muestra un 403 en vez de la pantalla
// igual q RequireAuth, la seguridad de verdad es el requireRol del back
import type { ReactNode } from "react";
import { Button, Result } from "antd";
import { useNavigate } from "react-router-dom";
import Ilustracion from "./Ilustracion";
import { COLORES } from "../configs/tema";
import { useAuth } from "../hooks/useAuth";
import type { Rol } from "../services/auth";

interface RequireRolProps {
  roles: Rol[];
  children: ReactNode;
}

export default function RequireRol({ roles, children }: RequireRolProps) {
  const { usuario } = useAuth();
  const navigate = useNavigate();

  // va siempre adentro de RequireAuth, asi q aca usuario ya existe. el "?" es por las dudas
  if (!usuario || !roles.includes(usuario.rol)) {
    return (
      <Result
        status="403"
        // el candado de la pantalla de contraseñas: "esto esta cerrado para tu rol"
        icon={<Ilustracion nombre="contrasenias" ancho={200} style={{ color: COLORES.violeta }} />}
        title="403"
        subTitle="No tenés permiso para ver esta pantalla."
        extra={
          // "/" lleva al inicio de su rol (lo resuelve App.tsx)
          <Button type="primary" onClick={() => navigate("/")}>
            Ir al inicio
          </Button>
        }
      />
    );
  }

  return children;
}
