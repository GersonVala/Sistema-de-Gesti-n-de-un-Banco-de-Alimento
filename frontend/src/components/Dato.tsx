// un dato de una tarjeta con su icono (ej el sobre al lado del email). el icono ayuda a reconocerlo,
// pero el texto dice todo: el icono va oculto para el lector de pantalla
// si el dato falta: una raya discreta a la vista, y "Sin email" (faltante) para el lector de pantalla
import type { ReactNode } from "react";

interface DatoProps {
  icono: ReactNode;
  // como se dice q falta (ej "Sin email")
  faltante?: string;
  children?: ReactNode;
}

export default function Dato({ icono, faltante, children }: DatoProps) {
  // falta si no vino nada (undefined, null, "") o si vino un "lista.length > 0 && ..." q dio false
  const falta = children === undefined || children === null || children === false || children === "";
  return (
    <span className={falta ? "dato dato-faltante" : "dato"}>
      <span className="dato-icono" aria-hidden="true">
        {icono}
      </span>
      {falta ? (
        <>
          <span aria-hidden="true">—</span>
          <span className="solo-lector">{faltante}</span>
        </>
      ) : (
        <span>{children}</span>
      )}
    </span>
  );
}
