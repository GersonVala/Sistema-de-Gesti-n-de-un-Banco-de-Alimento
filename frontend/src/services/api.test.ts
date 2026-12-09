// tests de la instancia de axios: q use la url del env, q mande el token y q avise si la sesion vencio
// no le pegan al back: cada pedido usa un "adapter" de mentira q devuelve lo q yo quiero
import { afterEach, describe, expect, it, vi } from "vitest";
import type { AxiosAdapter, InternalAxiosRequestConfig } from "axios";
import { api, EVENTO_SESION_VENCIDA } from "./api";
import { borrarToken, guardarToken, obtenerToken } from "./token";

// adapter = la parte de axios q hace el pedido de verdad. lo reemplazo por uno q
// responde con el status q le digo y me guarda la config para ver q headers se mandaron
function adapterQueResponde(status: number) {
  const pedidos: InternalAxiosRequestConfig[] = [];
  const adapter: AxiosAdapter = async (config) => {
    pedidos.push(config);
    const respuesta = { data: {}, status, statusText: "", headers: {}, config };
    // axios trata como error todo lo q no sea 2xx: lo imito para probar el interceptor de errores
    if (status >= 400) {
      throw Object.assign(new Error(`status ${status}`), { isAxiosError: true, response: respuesta, config });
    }
    return respuesta;
  };
  return { adapter, pedidos };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("token en localStorage", () => {
  it("guarda, lee y borra el token", () => {
    expect(obtenerToken()).toBeNull();

    guardarToken("abc123");
    expect(obtenerToken()).toBe("abc123");

    borrarToken();
    expect(obtenerToken()).toBeNull();
  });
});

describe("api", () => {
  it("usa la url del back q viene de VITE_API_URL", () => {
    expect(api.defaults.baseURL).toBe("http://api-de-prueba/api");
  });

  it("si hay token, lo manda en el header Authorization", async () => {
    guardarToken("abc123");
    const { adapter, pedidos } = adapterQueResponde(200);

    await api.get("/algo", { adapter });

    expect(pedidos[0]?.headers.Authorization).toBe("Bearer abc123");
  });

  it("si no hay token, no manda el header", async () => {
    const { adapter, pedidos } = adapterQueResponde(200);

    await api.get("/algo", { adapter });

    expect(pedidos[0]?.headers.Authorization).toBeUndefined();
  });

  it("con un 401 y habia token: borra el token y avisa q la sesion vencio", async () => {
    // Arrange: escucho el evento q dispara el interceptor
    guardarToken("token-vencido");
    const escuchar = vi.fn();
    window.addEventListener(EVENTO_SESION_VENCIDA, escuchar);
    const { adapter } = adapterQueResponde(401);

    // Act: el pedido igual tiene q fallar (el q llamo se entera del error)
    await expect(api.get("/algo", { adapter })).rejects.toThrow();

    // Assert
    expect(obtenerToken()).toBeNull();
    expect(escuchar).toHaveBeenCalledOnce();
    window.removeEventListener(EVENTO_SESION_VENCIDA, escuchar);
  });

  it("con un 401 sin token (ej login con contraseña mal) NO avisa sesion vencida", async () => {
    const escuchar = vi.fn();
    window.addEventListener(EVENTO_SESION_VENCIDA, escuchar);
    const { adapter } = adapterQueResponde(401);

    await expect(api.post("/auth/login", {}, { adapter })).rejects.toThrow();

    expect(escuchar).not.toHaveBeenCalled();
    window.removeEventListener(EVENTO_SESION_VENCIDA, escuchar);
  });
});
