// el encabezado de cada pantalla: banda violeta de borde a borde con el titulo, q hay en la pantalla,
// las acciones (ej "Nuevo donante") y el dibujo de la seccion en dorado
// lo de abajo (la "hoja" blanca con la tabla) se monta un poco encima de la banda (ver .hoja en index.css)
import type { CSSProperties, ReactNode } from "react";
import { ConfigProvider, Typography } from "antd";
import Ilustracion, { type NombreIlustracion } from "./Ilustracion";
import { COLORES, ESPACIO_PAGINA } from "../configs/tema";

interface EncabezadoPaginaProps {
  titulo: ReactNode;
  // una oracion q explique q hay en la pantalla
  descripcion: ReactNode;
  ilustracion: NombreIlustracion;
  // botones a la derecha del titulo
  acciones?: ReactNode;
  // algo q va abajo del titulo, adentro de la banda (ej los numeros del panel)
  children?: ReactNode;
}

// sobre el violeta el boton principal violeta no se veria: adentro de la banda el "primario" pasa a ser dorado con texto oscuro
const TEMA_BANDA = {
  token: { colorPrimary: COLORES.dorado, colorTextLightSolid: COLORES.textoOscuro },
};

export default function EncabezadoPagina({ titulo, descripcion, ilustracion, acciones, children }: EncabezadoPaginaProps) {
  // index.css no lee tema.ts: le paso los colores y el espacio como variables de CSS
  const variables = {
    "--banda-fondo": COLORES.violeta,
    "--banda-acento": COLORES.dorado,
    "--fondo-ilustracion": COLORES.violeta,
    "--espacio-pagina": `${ESPACIO_PAGINA}px`,
  } as CSSProperties;

  return (
    <header className="encabezado-pagina" style={variables}>
      <div className="encabezado-contenido">
        <div className="encabezado-textos">
          <Typography.Title level={1} className="encabezado-titulo">
            {titulo}
          </Typography.Title>
          <Typography.Paragraph className="encabezado-descripcion">{descripcion}</Typography.Paragraph>
          {acciones && (
            <ConfigProvider theme={TEMA_BANDA}>
              <div className="encabezado-acciones">{acciones}</div>
            </ConfigProvider>
          )}
        </div>
        <Ilustracion nombre={ilustracion} ancho={176} className="encabezado-ilustracion" />
      </div>
      {children && <div className="encabezado-extra">{children}</div>}
    </header>
  );
}
