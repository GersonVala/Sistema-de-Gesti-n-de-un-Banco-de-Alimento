// buscar en el back mientras se escribe (la usan los Select q buscan: uno o varios valores)
// trae los primeros resultados de entrada y, al escribir, espera q termines (debounce) antes de preguntar
import { useEffect, useState } from "react";
import { useValorDemorado } from "./useValorDemorado";

// OJO: buscar tiene q ser una funcion fija (definida afuera del componente), si no se buscaria en cada render
export function useBusquedaRemota<T>(buscar: (texto: string) => Promise<T[]>) {
  const [texto, setTexto] = useState("");
  const busqueda = useValorDemorado(texto.trim(), 300);
  const [resultados, setResultados] = useState<T[]>([]);

  useEffect(() => {
    // si llega la respuesta de una busqueda vieja (ya se escribio otra cosa), se descarta
    let vigente = true;
    buscar(busqueda)
      .then((items) => vigente && setResultados(items))
      .catch(() => vigente && setResultados([]));
    return () => {
      vigente = false;
    };
  }, [buscar, busqueda]);

  return { resultados, setTexto };
}
