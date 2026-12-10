// tests del service de productos: miro q le pida al back la url y los datos correctos
import { afterEach, describe, expect, it, vi } from "vitest";
import type { AxiosResponse } from "axios";
import { api } from "./api";
import { actualizarProducto, crearProducto, eliminarProducto, listarProductos, type Producto } from "./productos";

const arroz: Producto = { _id: "p1", nombre: "Arroz", categoria: "ALMACEN", unidadMedida: "KG" };
const datos = { nombre: "Arroz", categoria: "ALMACEN", unidadMedida: "KG" } as const;
const respuesta = <T,>(data: T) => ({ data }) as AxiosResponse<T>;

afterEach(() => {
  vi.restoreAllMocks();
});

describe("service de productos", () => {
  it("listarProductos manda la pagina y los filtros como query string", async () => {
    const pagina = { productos: [arroz], total: 1, pagina: 1, limite: 10 };
    const get = vi.spyOn(api, "get").mockResolvedValue(respuesta(pagina));

    expect(await listarProductos({ pagina: 1, limite: 10, categoria: "ALMACEN" })).toEqual(pagina);
    expect(get).toHaveBeenCalledWith("/productos", { params: { pagina: 1, limite: 10, categoria: "ALMACEN" } });
  });

  it("crear, actualizar y eliminar le pegan a la url correcta", async () => {
    const post = vi.spyOn(api, "post").mockResolvedValue(respuesta({ producto: arroz }));
    const put = vi.spyOn(api, "put").mockResolvedValue(respuesta({ producto: arroz }));
    const borrar = vi.spyOn(api, "delete").mockResolvedValue(respuesta(undefined));

    expect(await crearProducto(datos)).toEqual(arroz);
    expect(await actualizarProducto("p1", datos)).toEqual(arroz);
    await eliminarProducto("p1");

    expect(post).toHaveBeenCalledWith("/productos", datos);
    expect(put).toHaveBeenCalledWith("/productos/p1", datos);
    expect(borrar).toHaveBeenCalledWith("/productos/p1");
  });
});
