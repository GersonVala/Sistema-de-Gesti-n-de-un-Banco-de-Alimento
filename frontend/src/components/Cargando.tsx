// mientras se verifica la sesion guardada (al recargar la pagina): el esqueleto de la app (la barra y la hoja)
// sin esto, por un instante se veria el login aunque la persona si tenga sesion
// y con la forma de la app, cuando llega no "salta" de una pantalla en blanco a la pantalla llena
import type { CSSProperties } from "react";
import { Skeleton } from "antd";
import { COLORES } from "../configs/tema";

export default function Cargando() {
  return (
    <div
      role="status"
      aria-label="Verificando tu sesión"
      className="cargando-app"
      style={{ "--cargando-barra": COLORES.violetaOscuro, "--cargando-fondo": COLORES.fondo } as CSSProperties}
    >
      <div className="cargando-barra" />
      <div className="cargando-hoja">
        <Skeleton active paragraph={{ rows: 6 }} />
      </div>
    </div>
  );
}
