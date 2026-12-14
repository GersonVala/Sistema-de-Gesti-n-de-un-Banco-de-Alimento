// un numero q "cuenta" desde 0 hasta su valor cuando aparece (los indicadores del panel)
// usa requestAnimationFrame: el navegador avisa en cada cuadro, asi la cuenta va al ritmo de la pantalla
// si la persona pidio menos movimiento en su sistema, el numero aparece directo
import { useEffect, useState } from "react";

const DURACION = 600;

function pidioMenosMovimiento(): boolean {
  return typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function useContador(final: number | undefined): number | undefined {
  const [actual, setActual] = useState(0);
  const sinMovimiento = pidioMenosMovimiento();

  useEffect(() => {
    if (final === undefined || sinMovimiento) return;
    let inicio: number | null = null;
    let cuadro = 0;
    const avanzar = (ahora: number) => {
      inicio ??= ahora;
      const avance = Math.min((ahora - inicio) / DURACION, 1);
      // "ease-out": rapido al principio y frena al llegar
      setActual(Math.round(final * (1 - (1 - avance) ** 3)));
      if (avance < 1) cuadro = requestAnimationFrame(avanzar);
    };
    cuadro = requestAnimationFrame(avanzar);
    // si el componente desaparece en el medio, corto la cuenta
    return () => cancelAnimationFrame(cuadro);
  }, [final, sinMovimiento]);

  if (final === undefined) return undefined;
  return sinMovimiento ? final : actual;
}
