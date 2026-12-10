// tests del service de organizaciones: miro q le pida al back la url y los datos correctos
import { afterEach, describe, expect, it, vi } from "vitest";
import type { AxiosResponse } from "axios";
import { api } from "./api";
import {
  actualizarOrganizacion,
  crearOrganizacion,
  eliminarOrganizacion,
  listarOrganizaciones,
  type Organizacion,
} from "./organizaciones";

const comedor: Organizacion = { _id: "o1", nombre: "Comedor", direccion: "Calle 1", personasAsistidas: 10 };
const datos = { nombre: "Comedor", direccion: "Calle 1", personasAsistidas: 10 };
const respuesta = <T,>(data: T) => ({ data }) as AxiosResponse<T>;

afterEach(() => {
  vi.restoreAllMocks();
});

describe("service de organizaciones", () => {
  it("listarOrganizaciones manda la pagina y la busqueda como query string", async () => {
    const pagina = { organizaciones: [comedor], total: 1, pagina: 1, limite: 10 };
    const get = vi.spyOn(api, "get").mockResolvedValue(respuesta(pagina));

    expect(await listarOrganizaciones({ pagina: 1, limite: 10, busqueda: "com" })).toEqual(pagina);
    expect(get).toHaveBeenCalledWith("/organizaciones", { params: { pagina: 1, limite: 10, busqueda: "com" } });
  });

  it("crear, actualizar y eliminar le pegan a la url correcta", async () => {
    const post = vi.spyOn(api, "post").mockResolvedValue(respuesta({ organizacion: comedor }));
    const put = vi.spyOn(api, "put").mockResolvedValue(respuesta({ organizacion: comedor }));
    const borrar = vi.spyOn(api, "delete").mockResolvedValue(respuesta(undefined));

    expect(await crearOrganizacion(datos)).toEqual(comedor);
    expect(await actualizarOrganizacion("o1", datos)).toEqual(comedor);
    await eliminarOrganizacion("o1");

    expect(post).toHaveBeenCalledWith("/organizaciones", datos);
    expect(put).toHaveBeenCalledWith("/organizaciones/o1", datos);
    expect(borrar).toHaveBeenCalledWith("/organizaciones/o1");
  });
});
