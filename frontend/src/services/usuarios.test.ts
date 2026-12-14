// tests del service de usuarios (gestion del coordinador): miro q le pida al back la url y los datos correctos
import { afterEach, describe, expect, it, vi } from "vitest";
import type { AxiosResponse } from "axios";
import { api } from "./api";
import { actualizarUsuario, crearUsuario, listarUsuarios } from "./usuarios";
import type { Usuario } from "./auth";

const ana: Usuario = { _id: "u2", nombre: "Ana Sosa", email: "ana@mail.com", rol: "VOLUNTARIO" };
const respuesta = <T,>(data: T) => ({ data }) as AxiosResponse<T>;

afterEach(() => {
  vi.restoreAllMocks();
});

describe("service de usuarios", () => {
  it("listarUsuarios manda la pagina, la busqueda y el rol como query string", async () => {
    const pagina = { usuarios: [ana], total: 1, pagina: 1, limite: 10 };
    const get = vi.spyOn(api, "get").mockResolvedValue(respuesta(pagina));

    expect(await listarUsuarios({ pagina: 1, limite: 10, busqueda: "ana", rol: "VOLUNTARIO" })).toEqual(pagina);
    expect(get).toHaveBeenCalledWith("/usuarios", { params: { pagina: 1, limite: 10, busqueda: "ana", rol: "VOLUNTARIO" } });
  });

  it("crearUsuario manda el alta con la contraseña y el rol, y devuelve el usuario", async () => {
    const post = vi.spyOn(api, "post").mockResolvedValue(respuesta({ usuario: ana }));
    const datos = { nombre: "Ana Sosa", email: "ana@mail.com", password: "clave1234", rol: "VOLUNTARIO" as const };

    expect(await crearUsuario(datos)).toEqual(ana);
    expect(post).toHaveBeenCalledWith("/usuarios", datos);
  });

  it("actualizarUsuario le pega al id con nombre, email y rol", async () => {
    const put = vi.spyOn(api, "put").mockResolvedValue(respuesta({ usuario: { ...ana, rol: "COORDINADOR" } }));
    const datos = { nombre: "Ana Sosa", email: "ana@mail.com", rol: "COORDINADOR" as const };

    expect((await actualizarUsuario("u2", datos)).rol).toBe("COORDINADOR");
    expect(put).toHaveBeenCalledWith("/usuarios/u2", datos);
  });
});
