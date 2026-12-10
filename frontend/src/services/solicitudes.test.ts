// tests del service de solicitudes de restablecimiento
import { afterEach, describe, expect, it, vi } from "vitest";
import type { AxiosResponse } from "axios";
import { api } from "./api";
import { listarSolicitudes, resolverSolicitud } from "./solicitudes";

const respuesta = <T,>(data: T) => ({ data }) as AxiosResponse<T>;

afterEach(() => {
  vi.restoreAllMocks();
});

describe("service de solicitudes", () => {
  it("listarSolicitudes manda la pagina y el estado", async () => {
    const pagina = { solicitudes: [], total: 0, pagina: 1, limite: 10 };
    const get = vi.spyOn(api, "get").mockResolvedValue(respuesta(pagina));

    expect(await listarSolicitudes({ pagina: 1, limite: 10, estado: "PENDIENTE" })).toEqual(pagina);
    expect(get).toHaveBeenCalledWith("/solicitudes", { params: { pagina: 1, limite: 10, estado: "PENDIENTE" } });
  });

  it("resolverSolicitud manda la contraseña nueva a /resolver", async () => {
    const solicitud = { _id: "s1", estado: "RESUELTA" };
    const post = vi.spyOn(api, "post").mockResolvedValue(respuesta({ solicitud }));

    expect(await resolverSolicitud("s1", "nueva12345")).toEqual(solicitud);
    expect(post).toHaveBeenCalledWith("/solicitudes/s1/resolver", { password: "nueva12345" });
  });
});
