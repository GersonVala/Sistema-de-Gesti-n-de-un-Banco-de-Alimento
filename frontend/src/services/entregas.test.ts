// tests del service de entregas: miro q le pida al back la url y los datos correctos
import { afterEach, describe, expect, it, vi } from "vitest";
import type { AxiosResponse } from "axios";
import { api } from "./api";
import { cambiarEstadoEntrega, crearEntrega, listarEntregas, obtenerEntrega } from "./entregas";

const respuesta = <T,>(data: T) => ({ data }) as AxiosResponse<T>;

afterEach(() => {
  vi.restoreAllMocks();
});

describe("service de entregas", () => {
  it("listarEntregas manda la pagina y los filtros como query string", async () => {
    const pagina = { entregas: [], total: 0, pagina: 1, limite: 10 };
    const get = vi.spyOn(api, "get").mockResolvedValue(respuesta(pagina));
    const filtros = { pagina: 1, limite: 10, organizacion: "o1", estado: "PENDIENTE" as const };

    expect(await listarEntregas(filtros)).toEqual(pagina);
    expect(get).toHaveBeenCalledWith("/entregas", { params: filtros });
  });

  it("obtener, crear y cambiar el estado le pegan a la url correcta y devuelven la entrega", async () => {
    const entrega = { _id: "e1" };
    const get = vi.spyOn(api, "get").mockResolvedValue(respuesta({ entrega }));
    const post = vi.spyOn(api, "post").mockResolvedValue(respuesta({ entrega }));
    const patch = vi.spyOn(api, "patch").mockResolvedValue(respuesta({ entrega }));
    const datos = { organizacion: "o1", fecha: "2026-12-20", items: [{ producto: "p1", cantidad: 7 }] };

    expect(await obtenerEntrega("e1")).toEqual(entrega);
    expect(await crearEntrega(datos)).toEqual(entrega);
    expect(await cambiarEstadoEntrega("e1", "CANCELADA")).toEqual(entrega);
    expect(get).toHaveBeenCalledWith("/entregas/e1");
    expect(post).toHaveBeenCalledWith("/entregas", datos);
    expect(patch).toHaveBeenCalledWith("/entregas/e1/estado", { estado: "CANCELADA" });
  });
});
