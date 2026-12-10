// tests del service de donaciones: miro q le pida al back la url y los datos correctos
import { afterEach, describe, expect, it, vi } from "vitest";
import type { AxiosResponse } from "axios";
import { api } from "./api";
import { listarDonaciones, obtenerDonacion, registrarDonacion } from "./donaciones";

const respuesta = <T,>(data: T) => ({ data }) as AxiosResponse<T>;

afterEach(() => {
  vi.restoreAllMocks();
});

describe("service de donaciones", () => {
  it("listarDonaciones manda la pagina y los filtros como query string", async () => {
    const pagina = { donaciones: [], total: 0, pagina: 1, limite: 10 };
    const get = vi.spyOn(api, "get").mockResolvedValue(respuesta(pagina));
    const filtros = { pagina: 1, limite: 10, donante: "dn1", desde: "2026-11-01", hasta: "2026-11-30" };

    expect(await listarDonaciones(filtros)).toEqual(pagina);
    expect(get).toHaveBeenCalledWith("/donaciones", { params: filtros });
  });

  it("obtenerDonacion y registrarDonacion le pegan a la url correcta y devuelven la donacion", async () => {
    const donacion = { _id: "d1" };
    const get = vi.spyOn(api, "get").mockResolvedValue(respuesta({ donacion }));
    const post = vi.spyOn(api, "post").mockResolvedValue(respuesta({ donacion }));
    const datos = {
      donante: "dn1",
      fechaIngreso: "2026-11-20",
      lotes: [{ producto: "p1", cantidad: 3, fechaVencimiento: "2027-01-01" }],
    };

    expect(await obtenerDonacion("d1")).toEqual(donacion);
    expect(await registrarDonacion(datos)).toEqual(donacion);
    expect(get).toHaveBeenCalledWith("/donaciones/d1");
    expect(post).toHaveBeenCalledWith("/donaciones", datos);
  });
});
