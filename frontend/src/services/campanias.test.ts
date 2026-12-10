// tests del service de campañas: q le pida al back la url y los datos correctos
import { afterEach, describe, expect, it, vi } from "vitest";
import type { AxiosResponse } from "axios";
import { api } from "./api";
import {
  actualizarCampania,
  crearCampania,
  eliminarCampania,
  listarCampanias,
  listarVoluntarios,
} from "./campanias";

const respuesta = <T,>(data: T) => ({ data }) as AxiosResponse<T>;

afterEach(() => {
  vi.restoreAllMocks();
});

describe("service de campañas", () => {
  it("listarCampanias manda la pagina y los filtros como query string", async () => {
    const pagina = { campanias: [], total: 0, pagina: 1, limite: 10 };
    const get = vi.spyOn(api, "get").mockResolvedValue(respuesta(pagina));
    const filtros = { pagina: 1, limite: 10, estado: "EN_CURSO" as const, busqueda: "club" };

    expect(await listarCampanias(filtros)).toEqual(pagina);
    expect(get).toHaveBeenCalledWith("/campanias", { params: filtros });
  });

  it("crear, actualizar y eliminar le pegan a la url correcta", async () => {
    const campania = { _id: "c1" };
    const post = vi.spyOn(api, "post").mockResolvedValue(respuesta({ campania }));
    const put = vi.spyOn(api, "put").mockResolvedValue(respuesta({ campania }));
    const del = vi.spyOn(api, "delete").mockResolvedValue(respuesta(undefined));
    const datos = { nombre: "Colecta", lugar: "Club", fechaInicio: "2026-12-20", fechaFin: "2026-12-21", voluntarios: ["u1"] };

    expect(await crearCampania(datos)).toEqual(campania);
    expect(await actualizarCampania("c1", datos)).toEqual(campania);
    await eliminarCampania("c1");
    expect(post).toHaveBeenCalledWith("/campanias", datos);
    expect(put).toHaveBeenCalledWith("/campanias/c1", datos);
    expect(del).toHaveBeenCalledWith("/campanias/c1");
  });

  it("listarVoluntarios busca en /usuarios/voluntarios y devuelve la lista", async () => {
    const ana = { _id: "u1", nombre: "Ana Sosa", email: "ana@mail.com" };
    const get = vi.spyOn(api, "get").mockResolvedValue(respuesta({ voluntarios: [ana], total: 1, pagina: 1, limite: 20 }));

    expect(await listarVoluntarios("ana")).toEqual([ana]);
    expect(get).toHaveBeenCalledWith("/usuarios/voluntarios", { params: { limite: 20, busqueda: "ana" } });
  });
});
