// test del service del panel: un solo pedido trae todo el resumen
import { afterEach, describe, expect, it, vi } from "vitest";
import type { AxiosResponse } from "axios";
import { api } from "./api";
import { obtenerResumenPanel } from "./panel";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("service del panel", () => {
  it("pide /panel y devuelve el resumen", async () => {
    const resumen = { productosConStock: 2 };
    const get = vi.spyOn(api, "get").mockResolvedValue({ data: { resumen } } as AxiosResponse);

    expect(await obtenerResumenPanel()).toEqual(resumen);
    expect(get).toHaveBeenCalledWith("/panel");
  });
});
