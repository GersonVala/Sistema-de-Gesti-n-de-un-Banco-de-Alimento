// toda la logica de un listado paginado DEL LADO DEL BACK, para reusar en cualquier pantalla
// (donantes, organizaciones, productos...). la pantalla solo dice COMO pedir una pagina y CON Q filtros
import { useEffect, useState } from "react";
import { mensajeDeError } from "../services/auth";

// lo minimo q tiene q devolver la funcion q pide una pagina: los registros y el total
export interface PaginaDeListado<T> {
  items: T[];
  total: number;
}

// los filtros q pide cada listado (ademas de pagina y limite). los undefined no se mandan
type Filtros = Record<string, string | number | undefined>;

// OJO: cargarPagina tiene q ser SIEMPRE la misma funcion (definida afuera del componente)
// si se crea una nueva en cada render, el efecto pediria la pagina en cada render, sin parar
export function useListadoPaginado<T, F extends Filtros>(
  cargarPagina: (pedido: F & { pagina: number; limite: number }) => Promise<PaginaDeListado<T>>,
  filtros: F,
  limite = 10,
) {
  const [pagina, setPagina] = useState(1);
  // sumarle 1 fuerza a pedir de nuevo la misma pagina (despues de crear, editar o borrar)
  const [recargas, setRecargas] = useState(0);
  const [resultado, setResultado] = useState<PaginaDeListado<T> | null>(null);
  const [error, setError] = useState<string | null>(null);

  // los filtros como texto: { tipo: "EMPRESA" } -> '{"tipo":"EMPRESA"}'
  // asi puedo comparar si cambiaron (dos objetos iguales igual son distintos para ===) y usarlos de dependencia
  // JSON.stringify ademas saca los undefined: esos filtros no se mandan
  const claveFiltros = JSON.stringify(filtros);

  // si cambiaron los filtros, vuelvo a la pagina 1 (la pagina 3 de otra busqueda no tiene sentido)
  // se hace DURANTE el render comparando con el valor anterior: es la forma q recomienda react
  // para "ajustar un estado cuando cambia una prop" (con un useEffect habria un render de mas con la pagina vieja)
  const [claveFiltrosAnterior, setClaveFiltrosAnterior] = useState(claveFiltros);
  if (claveFiltros !== claveFiltrosAnterior) {
    setClaveFiltrosAnterior(claveFiltros);
    setPagina(1);
  }

  // "cargando" no se guarda, se deduce: cada pedido tiene una clave y guardo la del ultimo q respondio
  // si no coincide con la actual, hay un pedido en camino
  const clave = `${claveFiltros}|${pagina}|${recargas}`;
  const [claveRespondida, setClaveRespondida] = useState<string | null>(null);
  const cargando = claveRespondida !== clave;

  useEffect(() => {
    // "cancelado": si cambio de pagina rapido, la respuesta vieja no pisa a la nueva
    let cancelado = false;
    const pedido = { ...(JSON.parse(claveFiltros) as F), pagina, limite };
    cargarPagina(pedido)
      // marco la clave como respondida JUNTO con los datos: un solo render
      .then((datos) => {
        if (cancelado) return;
        setResultado(datos);
        setError(null);
        setClaveRespondida(clave);
      })
      .catch((e: unknown) => {
        if (cancelado) return;
        setError(mensajeDeError(e));
        setClaveRespondida(clave);
      });
    return () => {
      cancelado = true;
    };
  }, [cargarPagina, clave, claveFiltros, pagina, limite]);

  const recargar = () => setRecargas((n) => n + 1);

  // despues de borrar: si era el ultimo de una pagina (q no es la 1ra), vuelvo una pagina
  // (sino quedaria mirando una pagina vacia). si no, recargo la misma
  const recargarTrasBorrar = () => {
    if (resultado?.items.length === 1 && pagina > 1) {
      setPagina(pagina - 1);
    } else {
      recargar();
    }
  };

  return {
    items: resultado?.items ?? [],
    total: resultado?.total ?? 0,
    pagina,
    setPagina,
    limite,
    cargando,
    error,
    // para q la pantalla muestre otros errores en el mismo lugar (ej "no se puede borrar")
    setError,
    recargar,
    recargarTrasBorrar,
  };
}
