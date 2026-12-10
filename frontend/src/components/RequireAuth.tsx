// "guardia" de las pantallas de adentro: si no hay sesion, manda al login
// OJO: esto NO es la seguridad (el javascript del navegador se puede tocar). la seguridad
// es el requireAuth del back: sin token valido la api no devuelve nada. esto es comodidad
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import Cargando from "./Cargando";

export default function RequireAuth() {
  const { usuario, cargando } = useAuth();
  const location = useLocation();

  // todavia no se si el token guardado sirve: espero (si no, mandaria al login a alguien con sesion)
  if (cargando) return <Cargando />;

  // sin sesion: al login, recordando a donde queria ir (el login lo lee y vuelve ahi despues de ingresar)
  if (!usuario) {
    return <Navigate to="/login" replace state={{ desde: location.pathname }} />;
  }

  // Outlet = las rutas de adentro (el Layout con sus pantallas)
  return <Outlet />;
}
