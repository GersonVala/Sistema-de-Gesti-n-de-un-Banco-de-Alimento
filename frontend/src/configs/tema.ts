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
  // fondo general: un blanco apenas lila (no el gris plano), y el lila de las filas al pasar el mouse
  fondo: "#f7f5fb",
  lilaSuave: "#f1ecf8",
  textoOscuro: "rgba(0, 0, 0, 0.88)", // el mismo color de texto q usa antd por defecto
} as const;

// las categorias de producto: pasteles propios, asi el rojo, el naranja y el verde quedan SOLO para estados
// (vencido, alerta, ok). cada fondo con su texto oscuro del mismo tono: todos pasan AA (4.5:1), el peor 6:1
export const COLORES_CATEGORIA = {
  ALMACEN: { fondo: "#f3e9d2", texto: "#6b5320" }, // arena
  LACTEOS: { fondo: "#dcebfa", texto: "#1f4e79" }, // celeste
  FRUTAS_Y_VERDURAS: { fondo: "#d8f0e6", texto: "#1e5c45" }, // menta
  CARNES: { fondo: "#fbe3d6", texto: "#7a3b1c" }, // durazno
  BEBIDAS: { fondo: "#e7e0f7", texto: "#4b3584" }, // lila
  HIGIENE_Y_LIMPIEZA: { fondo: "#f8ddeb", texto: "#7a2452" }, // rosa
  OTROS: { fondo: "#eceaf1", texto: "#4a4557" }, // gris lavanda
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
    borderRadius: 6,
    // el compacto achica la letra a 12: la subo a 14 (y las chicas, como las etiquetas, quedan en 12)
    fontSize: 14,
    colorBgLayout: COLORES.fondo,
    // el gris de los textos secundarios: el de antd (45% de negro) no llega al contraste minimo, este si (5:1)
    colorTextDescription: "rgba(0, 0, 0, 0.62)",
    colorTextTertiary: "rgba(0, 0, 0, 0.62)",
  },
  components: {
    // la fila de una tabla se marca en lila al pasar el mouse
    Table: {
      rowHoverBg: COLORES.lilaSuave,
    },
    // las etiquetas (estado, categoria, vencimiento): el compacto las deja en 10px, ilegibles. 12px como minimo
    Tag: {
      fontSizeSM: 12,
      lineHeightSM: 1.67,
    },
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
