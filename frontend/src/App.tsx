import { Navigate, Route, Routes } from "react-router-dom";
import Layout from "./components/Layout";
import NotFound from "./routes/NotFound";
import Login from "./routes/Login";
import Registro from "./routes/Registro";
import RecuperarContrasena from "./routes/RecuperarContrasena";
import Panel from "./routes/Panel";
import Donantes from "./routes/Donantes";
import Organizaciones from "./routes/Organizaciones";
import Donaciones from "./routes/Donaciones";
import Entregas from "./routes/Entregas";
import Campanias from "./routes/Campanias";

// aca estan TODAS las rutas de la app, es como el "mapa" del front
export default function App() {
  return (
    <Routes>
      {/* login, registro y recuperar contraseña van afuera del Layout para q se vean sin el menu */}
      <Route path="login" element={<Login />} />
      <Route path="registro" element={<Registro />} />
      <Route path="recuperar-contrasena" element={<RecuperarContrasena />} />

      {/* ruta "layout": no tiene path, solo envuelve a las de adentro con el menu */}
      {/* las rutas hijas se dibujan en el <Outlet /> del Layout */}
      <Route element={<Layout />}>
        {/* index = la ruta "/" pelada, la mando al panel. replace para q no quede en el historial */}
        <Route index element={<Navigate to="/panel" replace />} />

        <Route path="panel" element={<Panel />} />
        <Route path="donantes" element={<Donantes />} />
        <Route path="organizaciones" element={<Organizaciones />} />
        <Route path="donaciones" element={<Donaciones />} />
        <Route path="entregas" element={<Entregas />} />
        <Route path="campanias" element={<Campanias />} />

        {/* * = cualquier ruta q no exista arriba */}
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
