// las iniciales de un nombre en un circulo (ej "Supermercado Día" -> "SD"), para reconocer a alguien de un vistazo
import { Avatar } from "antd";

function iniciales(nombre: string): string {
  return nombre
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((palabra) => palabra[0]!.toUpperCase())
    .join("");
}

interface InicialesProps {
  nombre: string;
  // fondo y texto (los manda el q lo usa, sacados de tema.ts)
  fondo: string;
  color: string;
  tamano?: number;
}

export default function Iniciales({ nombre, fondo, color, tamano = 44 }: InicialesProps) {
  // aria-hidden: el nombre completo ya esta escrito al lado
  return (
    <Avatar size={tamano} aria-hidden="true" style={{ background: fondo, color, flex: "none", fontWeight: 600 }}>
      {iniciales(nombre)}
    </Avatar>
  );
}
