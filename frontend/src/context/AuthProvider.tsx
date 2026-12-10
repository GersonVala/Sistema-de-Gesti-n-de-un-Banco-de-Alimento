// el componente q LLENA el contexto de auth. envuelve a toda la app en main.tsx
// tiene q estar adentro del BrowserRouter xq usa useNavigate para mandar al login
import { useEffect, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { AuthContext } from "./AuthContext";
import { EVENTO_SESION_VENCIDA } from "../services/api";
import { obtenerToken } from "../services/token";
import { cerrarSesion, iniciarSesion, obtenerUsuarioActual, type DatosLogin, type Usuario } from "../services/auth";

export function AuthProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  // si hay token guardado arranco "cargando": todavia no se de quien es hasta q responda /auth/yo
  // (la funcion adentro de useState corre una sola vez, al montar)
  const [cargando, setCargando] = useState(() => obtenerToken() !== null);

  // al abrir la pagina: si hay token guardado, le pregunto al back de quien es
  // asi recargar la pagina (F5) no te saca de la sesion
  useEffect(() => {
    if (!obtenerToken()) return;
    // "cancelado" evita actualizar el estado si el componente se desmonto antes de q llegue la respuesta
    let cancelado = false;
    obtenerUsuarioActual()
      .then((u) => {
        if (!cancelado) setUsuario(u);
      })
      .catch(() => {
        // token vencido o invalido: queda sin usuario (el interceptor de api.ts ya borro el token)
        if (!cancelado) setUsuario(null);
      })
      .finally(() => {
        if (!cancelado) setCargando(false);
      });
    // la funcion q devuelve un useEffect es la "limpieza": corre al desmontar
    return () => {
      cancelado = true;
    };
  }, []);

  // escucho el aviso de api.ts: si un pedido dio 401 con token, la sesion vencio -> al login
  // replace: true para q "atras" no vuelva a una pantalla q ya no puede ver
  useEffect(() => {
    const alVencer = () => {
      setUsuario(null);
      navigate("/login", { replace: true, state: { sesionVencida: true } });
    };
    window.addEventListener(EVENTO_SESION_VENCIDA, alVencer);
    // limpieza: si no saco el listener, se acumularia uno nuevo cada vez q se monta
    return () => window.removeEventListener(EVENTO_SESION_VENCIDA, alVencer);
  }, [navigate]);

  // ingresar: llama al back (guarda el token) y deja el usuario en el contexto
  // si falla, el error sigue de largo para q la pantalla de login muestre el mensaje
  const ingresar = async (datos: DatosLogin): Promise<Usuario> => {
    const u = await iniciarSesion(datos);
    setUsuario(u);
    return u;
  };

  const salir = () => {
    cerrarSesion();
    setUsuario(null);
    navigate("/login", { replace: true });
  };

  return <AuthContext.Provider value={{ usuario, cargando, ingresar, salir }}>{children}</AuthContext.Provider>;
}
