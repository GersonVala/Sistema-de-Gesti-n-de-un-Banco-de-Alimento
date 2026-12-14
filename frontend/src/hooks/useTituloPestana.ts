// el titulo de la pestaña del navegador segun la pantalla ("Entregas · Fundación SI")
// sirve para reconocer la pestaña entre varias abiertas, y es lo primero q lee el lector de pantalla al cambiar de pagina
// al salir de la pantalla deja el titulo q habia antes
import { useEffect } from "react";

export function useTituloPestana(texto: string | undefined) {
  useEffect(() => {
    if (!texto) return;
    const anterior = document.title;
    document.title = `${texto} · Fundación SI`;
    return () => {
      document.title = anterior;
    };
  }, [texto]);
}
