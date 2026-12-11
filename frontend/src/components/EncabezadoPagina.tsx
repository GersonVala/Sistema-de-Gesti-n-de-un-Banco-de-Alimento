// el encabezado de cada pantalla, en dos versiones:
// - "compacto" (todas): una barra clara de una fila con de q seccion es, el titulo y las acciones
// - "hero" (solo el panel): la banda violeta con degrade, el saludo, la fecha, las acciones y el dibujo
// asi el violeta fuerte queda para la portada y las pantallas de trabajo van directo al contenido
import type { CSSProperties, ReactNode } from "react";
import { Breadcrumb, ConfigProvider, Typography } from "antd";
import Ilustracion, { type NombreIlustracion } from "./Ilustracion";
import { COLORES, ESPACIO_PAGINA } from "../configs/tema";
import { useTituloPestana } from "../hooks/useTituloPestana";

interface EncabezadoPaginaProps {
  titulo: ReactNode;
  ilustracion: NombreIlustracion;
  variante?: "compacto" | "hero";
  // el grupo del menu donde esta la pantalla (ej "Donaciones"): se muestra como ruta arriba del titulo
  seccion?: string;
  // una linea abajo del titulo (solo en el hero, ej la fecha de hoy)
  subtitulo?: ReactNode;
  // los botones (ej "Nuevo donante")
  acciones?: ReactNode;
  // algo q va abajo del titulo, adentro de la banda (ej los numeros del panel)
  children?: ReactNode;
  // el nombre de la pestaña del navegador, si no es el titulo (ej el panel saluda "Hola, Ana" pero la pestaña dice "Panel")
  pestana?: string;
}

// el boton principal va en amarillo con texto oscuro (8.7:1): sobre el violeta del hero un boton violeta no se veria
const TEMA_ACCIONES = {
  token: { colorPrimary: COLORES.amarillo, colorTextLightSolid: COLORES.textoMarca },
};

export default function EncabezadoPagina({
  titulo,
  ilustracion,
  variante = "compacto",
  seccion,
  subtitulo,
  acciones,
  children,
  pestana,
}: EncabezadoPaginaProps) {
  useTituloPestana(pestana ?? (typeof titulo === "string" ? titulo : undefined));
  // index.css no lee tema.ts: le paso los colores y el espacio como variables de CSS
  const variables = {
    "--hero-desde": COLORES.heroDesde,
    "--hero-hasta": COLORES.heroHasta,
    "--encabezado-acento": COLORES.violetaOscuro,
    "--espacio-pagina": `${ESPACIO_PAGINA}px`,
  } as CSSProperties;
  const esHero = variante === "hero";

  return (
    <header className={`encabezado-pagina encabezado-${variante}`} style={variables}>
      <div className="encabezado-contenido">
        <div className="encabezado-textos">
          {seccion && (
            <Breadcrumb aria-label="Estás en" className="encabezado-ruta" items={[{ title: seccion }, { title: titulo }]} />
          )}
          <Typography.Title level={1} className="encabezado-titulo">
            {titulo}
          </Typography.Title>
          {esHero && subtitulo && <div className="encabezado-subtitulo">{subtitulo}</div>}
          {esHero && acciones && (
            <ConfigProvider theme={TEMA_ACCIONES}>
              <div className="encabezado-acciones">{acciones}</div>
            </ConfigProvider>
          )}
        </div>
        {/* en el compacto las acciones van a la derecha, en la misma fila q el titulo */}
        {!esHero && acciones && (
          <ConfigProvider theme={TEMA_ACCIONES}>
            <div className="encabezado-acciones">{acciones}</div>
          </ConfigProvider>
        )}
        {esHero && <Ilustracion nombre={ilustracion} ancho={150} animada className="encabezado-ilustracion" />}
      </div>
      {children && <div className="encabezado-extra">{children}</div>}
    </header>
  );
}
