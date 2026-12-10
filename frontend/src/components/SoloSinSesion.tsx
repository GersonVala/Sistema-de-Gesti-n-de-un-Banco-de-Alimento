// lo contrario de RequireAuth: login, registro y recuperar son para quien NO tiene sesion
// si ya la tiene, lo mando adentro (no tiene sentido mostrarle el login de nuevo)
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { destinoAlIngresar } from "../utils/rutas";
import Cargando from "./Cargando";

export default function SoloSinSesion() {
  const { usuario, cargando } = useAuth();
  const location = useLocation();

  if (cargando) return <Cargando />;

  // mismo destino q calcula el login al ingresar: a donde queria ir, o al inicio de su rol
  if (usuario) return <Navigate to={destinoAlIngresar(usuario.rol, location.state)} replace />;

  return <Outlet />;
}
