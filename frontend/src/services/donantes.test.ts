// tests del service de donantes: miro q le pida al back la url y los datos correctos
import { afterEach, describe, expect, it, vi } from "vitest";
import type { AxiosResponse } from "axios";
import { api } from "./api";
import { actualizarDonante, crearDonante, eliminarDonante, listarDonantes, type Donante } from "./donantes";

const dia: Donante = { _id: "d1", nombre: "Supermercado Día", tipo: "EMPRESA" };
const respuesta = <T,>(data: T) => ({ data }) as AxiosResponse<T>;

afterEach(() => {
  vi.restoreAllMocks();
});

describe("service de donantes", () => {
  it("listarDonantes manda la pagina y los filtros como query string y devuelve la pagina", async () => {
    const pagina = { donantes: [dia], total: 1, pagina: 2, limite: 5 };
    const get = vi.spyOn(api, "get").mockResolvedValue(respuesta(pagina));

    const resultado = await listarDonantes({ pagina: 2, limite: 5, tipo: "EMPRESA", busqueda: "super" });

    expect(get).toHaveBeenCalledWith("/donantes", { params: { pagina: 2, limite: 5, tipo: "EMPRESA", busqueda: "super" } });
    expect(resultado).toEqual(pagina);
  });

  it("crearDonante hace POST y devuelve el donante creado", async () => {
    const post = vi.spyOn(api, "post").mockResolvedValue(respuesta({ donante: dia }));

    expect(await crearDonante({ nombre: "Supermercado Día", tipo: "EMPRESA" })).toEqual(dia);
    expect(post).toHaveBeenCalledWith("/donantes", { nombre: "Supermercado Día", tipo: "EMPRESA" });
  });

  it("actualizarDonante hace PUT al donante", async () => {
    const put = vi.spyOn(api, "put").mockResolvedValue(respuesta({ donante: dia }));

    expect(await actualizarDonante("d1", { nombre: "Supermercado Día", tipo: "EMPRESA" })).toEqual(dia);
    expect(put).toHaveBeenCalledWith("/donantes/d1", { nombre: "Supermercado Día", tipo: "EMPRESA" });
  });

  it("eliminarDonante hace DELETE al donante", async () => {
    const borrar = vi.spyOn(api, "delete").mockResolvedValue(respuesta(undefined));

    await eliminarDonante("d1");

    expect(borrar).toHaveBeenCalledWith("/donantes/d1");
  });
});
