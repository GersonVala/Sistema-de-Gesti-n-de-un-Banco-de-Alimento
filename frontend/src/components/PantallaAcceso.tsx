import type { CSSProperties, ReactNode } from "react";
import { COLORES } from "../configs/tema";
// vite convierte el import de una imagen en su URL final (con un hash en el nombre para el cache)
// si el archivo no existe, falla al compilar en vez de mostrar un hueco
import fondoLogin from "../assets/fondos/login.webp";

interface PantallaAccesoProps {
  // lo q va adentro de la tarjeta (el formulario de login o el de registro)
  children: ReactNode;
}

// el fondo animado + la tarjeta de vidrio. lo comparten el login y el registro,
// asi las dos pantallas se ven iguales y el efecto se escribe una sola vez
// (los estilos estan en index.css, buscar "pantalla de login")
export default function PantallaAcceso({ children }: PantallaAccesoProps) {
  // el index.css no puede leer tema.ts ni el import de la imagen, asi q se los paso como variables de CSS
  const variablesCss = {
    "--login-fondo": `url(${fondoLogin})`,
    "--login-violeta": COLORES.violeta,
    "--login-violeta-oscuro": COLORES.violetaOscuro,
    "--login-dorado": COLORES.dorado,
  } as CSSProperties;

  return (
    // capas apiladas de atras para adelante: la imagen, un velo violeta, el grano y la escena
    <div className="login" style={variablesCss}>
      {/* la ilustracion. aria-hidden xq es decorativa, el lector de pantalla la saltea */}
      <div className="login-fondo" aria-hidden />
      {/* velo violeta q oscurece abajo, asi la tarjeta resalta y todo queda en los colores de la fundacion */}
      <div className="login-velo" aria-hidden />

      {/* la "escena" = anillos dorados + tarjeta. el div los agrupa para q los anillos queden centrados en la tarjeta */}
      <div className="login-escena">
        {/* anillos dorados como los del logo de la fundacion: se dibujan solos al entrar y despues giran lento */}
        {/* no son circulos perfectos a proposito (rx distinto de ry y rotados): asi parecen trazos a mano, como en el logo */}
        {/* pathLength=1 hace q el largo de cada trazo valga 1, asi la animacion de "dibujarse" es simple en el CSS */}
        <svg className="login-anillos" viewBox="0 0 600 600" aria-hidden>
          <g className="anillo anillo-1">
            <ellipse cx="300" cy="300" rx="272" ry="258" pathLength={1} />
          </g>
          <g className="anillo anillo-2">
            <ellipse cx="300" cy="300" rx="250" ry="266" transform="rotate(-12 300 300)" pathLength={1} />
          </g>
          <g className="anillo anillo-3">
            <ellipse cx="300" cy="300" rx="286" ry="276" transform="rotate(20 300 300)" pathLength={1} />
          </g>
        </svg>

        {/* la tarjeta, de vidrio esmerilado (difumina lo q tiene atras) */}
        <section className="login-tarjeta">
          {/* el isotipo de la fundacion (la "Sí" con el anillo) asomando por arriba de la tarjeta */}
          {/* width y height fijos para q el navegador reserve el lugar antes de cargarlo */}
          <img className="login-insignia" src="/logos/logo-small.png" alt="Fundación SI" width={76} height={76} />
          {children}
        </section>
      </div>
    </div>
  );
}
