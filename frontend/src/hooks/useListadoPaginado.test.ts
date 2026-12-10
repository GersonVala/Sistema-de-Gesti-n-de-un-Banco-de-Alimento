// tests del hook de listados: renderHook lo usa como lo usaria un componente, sin dibujar pantalla
import { describe, expect, it, vi } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import { useListadoPaginado, type PaginaDeListado } from "./useListadoPaginado";

// una funcion q "pide una pagina" de mentira: devuelve tantos items como le digo, con el total q le digo
function pedirPagina(itemsPorPagina: number, total: number) {
  return vi.fn(async () => ({ items: Array.from({ length: itemsPorPagina }, (_, i) => i), total }) as PaginaDeListado<number>);
}

describe("useListadoPaginado", () => {
  it("pide la pagina 1 con los filtros y devuelve los items y el total", async () => {
    const cargar = pedirPagina(10, 25);

    const { result } = renderHook(() => useListadoPaginado(cargar, { tipo: "EMPRESA" }));

    await waitFor(() => expect(result.current.cargando).toBe(false));
    expect(cargar).toHaveBeenCalledWith({ pagina: 1, limite: 10, tipo: "EMPRESA" });
    expect(result.current.items).toHaveLength(10);
    expect(result.current.total).toBe(25);
  });

  it("los filtros undefined no se mandan", async () => {
    const cargar = pedirPagina(1, 1);

    renderHook(() => useListadoPaginado(cargar, { tipo: undefined, busqueda: undefined }));

    await waitFor(() => expect(cargar).toHaveBeenCalledWith({ pagina: 1, limite: 10 }));
  });

  it("si cambian los filtros vuelve a la pagina 1", async () => {
    const cargar = pedirPagina(10, 25);
    const { result, rerender } = renderHook(({ busqueda }) => useListadoPaginado(cargar, { busqueda }), {
      initialProps: { busqueda: "" },
    });
    act(() => result.current.setPagina(3));
    await waitFor(() => expect(cargar).toHaveBeenLastCalledWith({ pagina: 3, limite: 10, busqueda: "" }));

    rerender({ busqueda: "super" });

    await waitFor(() => expect(cargar).toHaveBeenLastCalledWith({ pagina: 1, limite: 10, busqueda: "super" }));
    expect(result.current.pagina).toBe(1);
  });

  it("al borrar el ultimo item de una pagina vuelve a la anterior (y no queda mirando una pagina vacia)", async () => {
    // la pagina 3 tiene un solo item
    const cargar = pedirPagina(1, 21);
    const { result } = renderHook(() => useListadoPaginado(cargar, {}));
    act(() => result.current.setPagina(3));
    await waitFor(() => expect(result.current.cargando).toBe(false));

    act(() => result.current.recargarTrasBorrar());

    expect(result.current.pagina).toBe(2);
  });

  it("al borrar con mas items en la pagina, recarga la misma pagina", async () => {
    const cargar = pedirPagina(5, 25);
    const { result } = renderHook(() => useListadoPaginado(cargar, {}));
    act(() => result.current.setPagina(2));
    await waitFor(() => expect(result.current.cargando).toBe(false));
    const pedidosAntes = cargar.mock.calls.length;

    act(() => result.current.recargarTrasBorrar());

    await waitFor(() => expect(cargar.mock.calls.length).toBe(pedidosAntes + 1));
    expect(result.current.pagina).toBe(2);
  });

  it("si falla, deja el mensaje de error", async () => {
    const cargar = vi.fn(async () => {
      throw new Error("se cayo");
    });

    const { result } = renderHook(() => useListadoPaginado(cargar, {}));

    await waitFor(() => expect(result.current.error).toBe("Ocurrió un error inesperado. Probá de nuevo."));
  });
});
