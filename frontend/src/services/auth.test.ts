// tests del servicio de auth: no le pegan al back, reemplazo los metodos de api con vi.spyOn
import { afterEach, describe, expect, it, vi } from "vitest";
import { AxiosError, type AxiosResponse } from "axios";
import { api } from "./api";
import { guardarToken, obtenerToken } from "./token";
import {
  cerrarSesion,
  iniciarSesion,
  mensajeDeError,
  obtenerUsuarioActual,
  registrarUsuario,
  solicitarRestablecimiento,
  type Usuario,
} from "./auth";

const ana: Usuario = { _id: "1", nombre: "Ana Pérez", email: "ana@mail.com", rol: "VOLUNTARIO" };

// una respuesta de axios de mentira con los datos q le paso
function respuesta<T>(data: T) {
  return { data } as AxiosResponse<T>;
}

// un error de axios como el q llega cuando el back responde con un codigo de error
function errorDelBack(status: number, data: unknown) {
  return new AxiosError("error", "ERR_BAD_REQUEST", undefined, undefined, { status, data } as AxiosResponse);
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("iniciarSesion", () => {
  it("manda email y contraseña a /auth/login, guarda el token y devuelve el usuario", async () => {
    const post = vi.spyOn(api, "post").mockResolvedValue(respuesta({ token: "abc123", usuario: ana }));

    const usuario = await iniciarSesion({ email: "ana@mail.com", password: "clave1234" });

    expect(post).toHaveBeenCalledWith("/auth/login", { email: "ana@mail.com", password: "clave1234" });
    expect(obtenerToken()).toBe("abc123");
    expect(usuario).toEqual(ana);
  });

  it("si el back rechaza, no guarda ningun token", async () => {
    vi.spyOn(api, "post").mockRejectedValue(errorDelBack(401, { error: "Credenciales inválidas" }));

    await expect(iniciarSesion({ email: "ana@mail.com", password: "mal" })).rejects.toThrow();

    expect(obtenerToken()).toBeNull();
  });
});

describe("las demas llamadas", () => {
  it("registrarUsuario manda los datos a /auth/registro y devuelve el usuario creado", async () => {
    const post = vi.spyOn(api, "post").mockResolvedValue(respuesta({ usuario: ana }));
    const datos = { nombre: "Ana Pérez", email: "ana@mail.com", password: "clave1234" };

    expect(await registrarUsuario(datos)).toEqual(ana);
    expect(post).toHaveBeenCalledWith("/auth/registro", datos);
  });

  it("solicitarRestablecimiento manda el email a /auth/recuperar y devuelve el mensaje del back", async () => {
    const post = vi.spyOn(api, "post").mockResolvedValue(respuesta({ mensaje: "Si el email está registrado..." }));

    expect(await solicitarRestablecimiento("ana@mail.com")).toBe("Si el email está registrado...");
    expect(post).toHaveBeenCalledWith("/auth/recuperar", { email: "ana@mail.com" });
  });

  it("obtenerUsuarioActual pide /auth/yo", async () => {
    const get = vi.spyOn(api, "get").mockResolvedValue(respuesta({ usuario: ana }));

    expect(await obtenerUsuarioActual()).toEqual(ana);
    expect(get).toHaveBeenCalledWith("/auth/yo");
  });

  it("cerrarSesion borra el token", () => {
    guardarToken("abc123");

    cerrarSesion();

    expect(obtenerToken()).toBeNull();
  });
});

describe("mensajeDeError", () => {
  it.each([
    ["el error q manda el back", errorDelBack(401, { error: "Credenciales inválidas" }), "Credenciales inválidas"],
    [
      "los detalles de validacion, si vienen",
      errorDelBack(400, { error: "Los datos enviados no son válidos", detalles: ["El nombre es obligatorio", "El email no es válido"] }),
      "El nombre es obligatorio. El email no es válido",
    ],
    [
      "un aviso de conexion si el back no responde",
      new AxiosError("Network Error", "ERR_NETWORK"),
      "No se pudo conectar con el servidor. Revisá tu conexión o probá de nuevo en un rato.",
    ],
    ["un mensaje generico para cualquier otro error", new Error("algo raro"), "Ocurrió un error inesperado. Probá de nuevo."],
  ])("devuelve %s", (_caso, error, esperado) => {
    expect(mensajeDeError(error)).toBe(esperado);
  });
});
