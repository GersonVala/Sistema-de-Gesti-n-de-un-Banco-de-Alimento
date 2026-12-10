import { Navigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { rutaInicio } from "../utils/rutas";

// para la ruta "/": cada rol tiene su pantalla de inicio (coordinador el panel, voluntario donaciones)
// va adentro de RequireAuth, asi q siempre hay usuario
export default function IrAlInicio() {
  const { usuario } = useAuth();
  return usuario ? <Navigate to={rutaInicio(usuario.rol)} replace /> : null;
}
