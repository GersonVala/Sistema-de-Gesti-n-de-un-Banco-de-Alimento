// el numero q "cuenta" desde 0 hasta el valor (los indicadores del panel)
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { useContador } from "./useContador";

// el setup de los tests dice q TODAS las media queries se cumplen (tambien "menos movimiento")
// aca pruebo los dos casos
function sistemaConMovimiento(conMovimiento: boolean) {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query.includes("prefers-reduced-motion") ? !conMovimiento : true,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("useContador", () => {
  it("cuenta desde 0 hasta el valor", async () => {
    sistemaConMovimiento(true);
    const { result } = renderHook(() => useContador(40));

    expect(result.current).toBe(0);
    await waitFor(() => expect(result.current).toBe(40));
  });

  it("si la persona pidio menos movimiento, muestra el valor de entrada", () => {
    sistemaConMovimiento(false);
    const { result } = renderHook(() => useContador(40));

    expect(result.current).toBe(40);
  });

  it("mientras no hay valor (cargando), no inventa un 0", () => {
    sistemaConMovimiento(true);
    const { result } = renderHook(() => useContador(undefined));

    expect(result.current).toBeUndefined();
  });
});
