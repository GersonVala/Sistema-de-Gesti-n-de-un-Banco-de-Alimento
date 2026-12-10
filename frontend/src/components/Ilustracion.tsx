// dibujos de linea de cada seccion, con el mismo trazo q los anillos del login
// son SVG escritos a mano (sin librerias): toman el color de "currentColor", asi el q los usa decide el color
// (en el encabezado van en dorado sobre el violeta, en las tablas vacias en violeta suave)
import type { CSSProperties, ReactNode } from "react";

export type NombreIlustracion =
  | "panel"
  | "donantes"
  | "donaciones"
  | "productos"
  | "stock"
  | "organizaciones"
  | "entregas"
  | "campanias"
  | "contrasenias"
  | "vacio";

// relleno suave: el mismo color del trazo pero casi transparente, le da "cuerpo" al dibujo
const RELLENO = { fill: "currentColor", fillOpacity: 0.16 };

// todos los dibujos estan en una grilla de 160x120
const DIBUJOS: Record<NombreIlustracion, ReactNode> = {
  // un tablero con barras: el resumen
  panel: (
    <>
      <rect x="40" y="16" width="80" height="96" rx="6" {...RELLENO} />
      <rect x="62" y="9" width="36" height="14" rx="4" />
      <path d="M54 98 H106" />
      <rect x="56" y="74" width="12" height="24" rx="2" />
      <rect x="74" y="58" width="12" height="40" rx="2" {...RELLENO} />
      <rect x="92" y="44" width="12" height="54" rx="2" />
      <path d="M54 40 H80 M54 50 H72" />
    </>
  ),
  // una caja abierta con un corazon arriba: alguien q dona
  donantes: (
    <>
      <path d="M80 36 C70 28 63 23 63 16 C63 11 67 7 72 7 C76 7 79 10 80 12 C81 10 84 7 88 7 C93 7 97 11 97 16 C97 23 90 28 80 36 Z" {...RELLENO} />
      <rect x="40" y="60" width="80" height="48" rx="3" {...RELLENO} />
      <path d="M40 60 L28 44 H70 L80 60 M120 60 L132 44 H90 L80 60" />
      <path d="M80 60 V108 M52 76 H66" />
    </>
  ),
  // cajones apilados: lo q entro al deposito
  donaciones: (
    <>
      <rect x="22" y="70" width="56" height="38" rx="3" {...RELLENO} />
      <rect x="82" y="70" width="56" height="38" rx="3" />
      <rect x="52" y="30" width="56" height="38" rx="3" />
      <path d="M22 89 H78 M82 89 H138 M52 49 H108" />
      <rect x="68" y="39" width="24" height="10" rx="2" {...RELLENO} />
      <path d="M12 112 H148" />
    </>
  ),
  // una lata, una botella y un paquete: el catalogo
  productos: (
    <>
      <path d="M22 52 V102 Q22 108 39 108 Q56 108 56 102 V52" {...RELLENO} />
      <ellipse cx="39" cy="52" rx="17" ry="5" />
      <path d="M22 68 Q39 73 56 68 M22 88 Q39 93 56 88" />
      <path d="M76 108 V60 Q76 50 84 46 V32 H94 V46 Q102 50 102 60 V108 Z" />
      <rect x="83" y="25" width="12" height="7" rx="2" {...RELLENO} />
      <rect x="76" y="68" width="26" height="20" {...RELLENO} />
      <path d="M114 108 L118 46 H146 L150 108 Z" {...RELLENO} />
      <path d="M118 46 L122 38 H142 L146 46 M124 70 H140" />
    </>
  ),
  // una estanteria con cajas: cuanto hay
  stock: (
    <>
      <path d="M24 10 V112 M136 10 V112 M24 44 H136 M24 78 H136 M24 112 H136" />
      <rect x="34" y="22" width="26" height="22" rx="2" {...RELLENO} />
      <rect x="64" y="28" width="20" height="16" rx="2" />
      <rect x="100" y="18" width="26" height="26" rx="2" />
      <rect x="40" y="54" width="30" height="24" rx="2" />
      <rect x="92" y="52" width="32" height="26" rx="2" {...RELLENO} />
      <rect x="34" y="90" width="22" height="22" rx="2" />
      <rect x="60" y="94" width="22" height="18" rx="2" {...RELLENO} />
      <path d="M100 112 V96 Q100 90 108 90 Q116 90 116 96 V112" />
    </>
  ),
  // una casa con un corazon en la ventana: un comedor o un hogar
  organizaciones: (
    <>
      <path d="M36 56 V108 H124 V56" {...RELLENO} />
      <path d="M24 62 L80 18 L136 62 M108 39 V22 H118 V47" />
      <path d="M70 108 V86 Q70 76 80 76 Q90 76 90 86 V108" />
      <rect x="44" y="70" width="18" height="16" rx="2" />
      <path d="M107 84 C103 81 100 79 100 76 C100 74 102 72 104 72 C105.5 72 106.5 73 107 74 C107.5 73 108.5 72 110 72 C112 72 114 74 114 76 C114 79 111 81 107 84 Z" {...RELLENO} />
      <path d="M12 108 H148" />
    </>
  ),
  // un camion: lo q sale hacia las organizaciones
  entregas: (
    <>
      <rect x="14" y="34" width="84" height="58" rx="3" {...RELLENO} />
      <path d="M98 50 H124 L142 72 V92 H98" />
      <path d="M106 58 H121 L132 72 H106 Z" />
      <circle cx="40" cy="96" r="11" fill="var(--fondo-ilustracion, #fff)" />
      <circle cx="118" cy="96" r="11" fill="var(--fondo-ilustracion, #fff)" />
      <path d="M56 70 C49 65 45 62 45 58 C45 55 47 53 50 53 C52 53 54 54 56 56 C58 54 60 53 62 53 C65 53 67 55 67 58 C67 62 63 65 56 70 Z" />
      <path d="M4 110 H156" />
    </>
  ),
  // un megafono: las colectas
  campanias: (
    <>
      <path d="M50 48 L110 24 V96 L50 72 Z" {...RELLENO} />
      <rect x="32" y="46" width="18" height="28" rx="4" />
      <path d="M60 76 L66 102 H78 L72 79" />
      <path d="M124 44 Q132 60 124 76 M136 34 Q150 60 136 86" />
    </>
  ),
  // un candado y una llave: las contraseñas
  contrasenias: (
    <>
      <rect x="28" y="54" width="56" height="48" rx="6" {...RELLENO} />
      <path d="M42 54 V40 Q42 24 56 24 Q70 24 70 40 V54" />
      <circle cx="56" cy="74" r="5" />
      <path d="M56 79 V88" />
      <circle cx="112" cy="46" r="16" {...RELLENO} />
      <circle cx="112" cy="46" r="5" />
      <path d="M123 58 L148 92 M138 78 L131 84 M144 86 L137 92" />
    </>
  ),
  // una caja abierta y vacia: no hay nada para mostrar
  vacio: (
    <>
      <ellipse cx="80" cy="110" rx="52" ry="5" {...RELLENO} stroke="none" />
      <path d="M40 58 V100 Q40 104 44 104 H116 Q120 104 120 100 V58" {...RELLENO} />
      <path d="M40 58 L28 40 H72 L80 58 M120 58 L132 40 H88 L80 58 M40 58 H120" />
      <path d="M64 22 L68 30 M80 16 V26 M96 22 L92 30" />
    </>
  ),
};

interface IlustracionProps {
  nombre: NombreIlustracion;
  // ancho en px (el alto sale de la proporcion 4:3)
  ancho?: number;
  className?: string;
  style?: CSSProperties;
}

export default function Ilustracion({ nombre, ancho = 160, className, style }: IlustracionProps) {
  return (
    // aria-hidden: es decorativa, el titulo y el texto ya dicen lo mismo
    <svg
      className={className ? `ilustracion ${className}` : "ilustracion"}
      viewBox="0 0 160 120"
      width={ancho}
      height={(ancho * 3) / 4}
      aria-hidden="true"
      focusable="false"
      style={style}
      fill="none"
      stroke="currentColor"
      strokeWidth={3}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {DIBUJOS[nombre]}
    </svg>
  );
}
