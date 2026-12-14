import { Route, Routes } from "react-router-dom";
import Layout from "./components/Layout";
import RequireAuth from "./components/RequireAuth";
import RequireRol from "./components/RequireRol";
import SoloSinSesion from "./components/SoloSinSesion";
import IrAlInicio from "./components/IrAlInicio";
import { ROL } from "./services/auth";
import NotFound from "./routes/NotFound";
import Login from "./routes/Login";
import Registro from "./routes/Registro";
import RecuperarContrasena from "./routes/RecuperarContrasena";
import Panel from "./routes/Panel";
import Donantes from "./routes/Donantes";
import Organizaciones from "./routes/Organizaciones";
import Productos from "./routes/Productos";
import Stock from "./routes/Stock";
import Donaciones from "./routes/Donaciones";
import Entregas from "./routes/Entregas";
import Campanias from "./routes/Campanias";
import Solicitudes from "./routes/Solicitudes";
import Usuarios from "./routes/Usuarios";

// aca estan TODAS las rutas de la app, es como el "mapa" del front
// las rutas sin path (solo element) son "envoltorios": dibujan algo y adentro, en su <Outlet />, las hijas
export default function App() {
  return (
    <Routes>
      {/* login, registro y recuperar: solo para quien NO tiene sesion, y sin el menu */}
      <Route element={<SoloSinSesion />}>
        <Route path="login" element={<Login />} />
        <Route path="registro" element={<Registro />} />
        <Route path="recuperar-contrasena" element={<RecuperarContrasena />} />
      </Route>

      {/* todo lo de adentro pide sesion (RequireAuth) y lleva el menu (Layout) */}
      <Route element={<RequireAuth />}>
        <Route element={<Layout />}>
          {/* index = la ruta "/" pelada: cada rol va a su pantalla de inicio */}
          <Route index element={<IrAlInicio />} />

          {/* el panel es solo del coordinador */}
          <Route
            path="panel"
            element={
              <RequireRol roles={[ROL.COORDINADOR]}>
                <Panel />
              </RequireRol>
            }
          />
          <Route path="donantes" element={<Donantes />} />
          <Route path="organizaciones" element={<Organizaciones />} />
          <Route path="productos" element={<Productos />} />
          <Route path="stock" element={<Stock />} />
          <Route path="donaciones" element={<Donaciones />} />
          <Route path="entregas" element={<Entregas />} />
          <Route path="campanias" element={<Campanias />} />
          {/* los pedidos de contraseña: solo el coordinador los atiende */}
          <Route
            path="solicitudes"
            element={
              <RequireRol roles={[ROL.COORDINADOR]}>
                <Solicitudes />
              </RequireRol>
            }
          />

          {/* la gestion de usuarios: solo el coordinador da de alta y cambia roles */}
          <Route
            path="usuarios"
            element={
              <RequireRol roles={[ROL.COORDINADOR]}>
                <Usuarios />
              </RequireRol>
            }
          />

          {/* * = cualquier ruta q no exista arriba */}
          <Route path="*" element={<NotFound />} />
        </Route>
      </Route>
    </Routes>
  );
}
