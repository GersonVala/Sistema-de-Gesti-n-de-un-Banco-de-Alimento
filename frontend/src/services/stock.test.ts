// tests del service de stock: miro q le pida al back la url y los datos correctos
import { afterEach, describe, expect, it, vi } from "vitest";
import type { AxiosResponse } from "axios";
import { api } from "./api";
import { listarStock, lotesPorVencer } from "./stock";

const respuesta = <T,>(data: T) => ({ data }) as AxiosResponse<T>;

afterEach(() => {
  vi.restoreAllMocks();
});

describe("service de stock", () => {
  it("listarStock manda la pagina y los filtros como query string", async () => {
    const pagina = { stock: [], total: 0, pagina: 1, limite: 10 };
    const get = vi.spyOn(api, "get").mockResolvedValue(respuesta(pagina));

    expect(await listarStock({ pagina: 1, limite: 10, categoria: "LACTEOS" })).toEqual(pagina);
    expect(get).toHaveBeenCalledWith("/stock", { params: { pagina: 1, limite: 10, categoria: "LACTEOS" } });
  });

  it("lotesPorVencer pide los proximos 7 dias si no se dice otra cosa", async () => {
    const get = vi.spyOn(api, "get").mockResolvedValue(respuesta({ dias: 7, lotes: [] }));

    expect(await lotesPorVencer()).toEqual({ dias: 7, lotes: [] });
    expect(get).toHaveBeenCalledWith("/stock/por-vencer", { params: { dias: 7 } });
  });
});
