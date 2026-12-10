// tema de antd con los colores de Fundación SI (sacados de su sitio y de su logo)
// la idea: los colores se definen SOLO aca. los componentes nunca llevan un hex suelto,
// asi si mañana cambia un color se cambia en un solo lugar y toda la app queda igual
import { theme, type ThemeConfig } from "antd";

// paleta de la fundacion. la exporto por si algun componente necesita un color q antd no cubre
export const COLORES = {
  violeta: "#704797", // color principal del sitio (contraste con blanco 6.9, pasa WCAG AA)
  violetaOscuro: "#583088", // el violeta mas oscuro del logo, para el menu lateral
  dorado: "#e0b840", // el anillo del logo
  // el dorado de los graficos: el del logo sobre blanco no llega al contraste minimo para una barra (3:1),
  // este es el mismo tono mas oscuro (validado con el script de paletas: contraste, daltonismo y separacion con el violeta)
  doradoGrafico: "#a8821a",
  magenta: "#cd265f", // botones rojos del sitio, lo uso para errores y para borrar
  verde: "#769e5d",
  turquesa: "#66b5ad",
  blanco: "#ffffff",
  textoOscuro: "rgba(0, 0, 0, 0.88)", // el mismo color de texto q usa antd por defecto
} as const;

// el espacio entre el borde de la pantalla y el contenido de cada pagina
// lo usa el Layout y tambien la banda del Panel (q lo "compensa" para llegar de borde a borde)
export const ESPACIO_PAGINA = 24;

export const tema: ThemeConfig = {
  // compactAlgorithm achica paddings y alturas: entran mas filas en las tablas
  algorithm: [theme.defaultAlgorithm, theme.compactAlgorithm],
  token: {
    colorPrimary: COLORES.violeta,
    colorError: COLORES.magenta,
    colorSuccess: COLORES.verde,
    colorWarning: COLORES.dorado,
    colorInfo: COLORES.turquesa,
    // los links: antd los pinta con colorInfo, pero el turquesa sobre blanco no llega al contraste minimo (4.5:1)
    colorLink: COLORES.violeta,
    borderRadius: 4,
  },
  components: {
    // la franja de arriba va en el violeta oscuro del logo, de borde a borde
    Layout: {
      headerBg: COLORES.violetaOscuro,
    },
    // el menu de arriba es "dark" (texto claro sobre violeta), estos son los tokens de esa version
    Menu: {
      darkItemBg: COLORES.violetaOscuro,
      darkSubMenuItemBg: COLORES.violetaOscuro,
      // fondo de los desplegables (Donaciones, Distribucion)
      darkPopupBg: COLORES.violetaOscuro,
      // el item seleccionado va en dorado con texto oscuro, como el anillo del logo
      darkItemSelectedBg: COLORES.dorado,
      darkItemSelectedColor: COLORES.textoOscuro,
    },
  },
};
