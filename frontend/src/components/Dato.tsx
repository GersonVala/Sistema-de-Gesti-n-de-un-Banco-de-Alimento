// un dato de una tarjeta con su icono (ej el sobre al lado del email). el icono ayuda a reconocerlo,
// pero el texto dice todo: el icono va oculto para el lector de pantalla
import type { ReactNode } from "react";

export default function Dato({ icono, children }: { icono: ReactNode; children: ReactNode }) {
  return (
    <span className="dato">
      <span className="dato-icono" aria-hidden="true">
        {icono}
      </span>
      <span>{children}</span>
    </span>
  );
}
