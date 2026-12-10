// devuelve el valor, pero recien cuando dejo de cambiar por un rato ("debounce")
// sirve para el buscador: si se escribe "supermercado" no quiero 12 pedidos al back (uno por letra),
// quiero UNO cuando la persona termino de escribir
import { useEffect, useState } from "react";

export function useValorDemorado<T>(valor: T, milisegundos: number): T {
  const [demorado, setDemorado] = useState(valor);

  useEffect(() => {
    // cada vez q cambia el valor arranco un reloj...
    const reloj = setTimeout(() => setDemorado(valor), milisegundos);
    // ...y si vuelve a cambiar antes de q termine, la limpieza cancela el reloj anterior
    // asi solo "llega" el ultimo valor, cuando pasaron los milisegundos sin cambios
    return () => clearTimeout(reloj);
  }, [valor, milisegundos]);

  return demorado;
}
