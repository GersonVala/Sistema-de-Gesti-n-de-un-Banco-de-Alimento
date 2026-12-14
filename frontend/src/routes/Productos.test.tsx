// tests de la pantalla de productos. el back esta simulado (vi.mock del service) y el usuario logueado tambien
// la logica del listado ya esta probada en useListadoPaginado: aca pruebo lo propio de productos
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import Productos from "./Productos";
import { useAuth } from "../hooks/useAuth";
import type { ValorAuth } from "../context/AuthContext";
import type { Rol } from "../services/auth";
import { crearProducto, eliminarProducto, listarProductos, type Producto } from "../services/productos";
import { errorDelBack } from "../test/errores";
import { elegirAccion } from "../test/acciones";

vi.mock("../services/productos", async (original) => ({
  ...(await original<typeof import("../services/productos")>()),
  listarProductos: vi.fn(),
  crearProducto: vi.fn(),
  actualizarProducto: vi.fn(),
  eliminarProducto: vi.fn(),
}));
vi.mock("../hooks/useAuth", () => ({ useAuth: vi.fn() }));

const arroz: Producto = { _id: "p1", nombre: "Arroz", categoria: "ALMACEN", unidadMedida: "KG" };
const leche: Producto = { _id: "p2", nombre: "Leche", categoria: "LACTEOS", unidadMedida: "LITRO" };

function dibujarComo(rol: Rol) {
  vi.mocked(useAuth).mockReturnValue({
    usuario: { _id: "u1", nombre: "Ana", email: "ana@mail.com", rol },
    cargando: false,
  } as ValorAuth);
  render(
    <MemoryRouter>
      <Productos />
    </MemoryRouter>,
  );
  return userEvent.setup({ delay: null });
}

async function listadoListo() {
  await screen.findByText("Arroz");
  await waitFor(() => expect(document.querySelector(".ant-spin-spinning")).toBeNull());
}

const ultimoPedido = () => vi.mocked(listarProductos).mock.lastCall?.[0];

beforeEach(() => {
  vi.mocked(listarProductos).mockResolvedValue({ productos: [arroz, leche], total: 2, pagina: 1, limite: 10 });
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("listado", () => {
  it("muestra los productos con su categoria y unidad en texto para personas", async () => {
    dibujarComo("VOLUNTARIO");
    await listadoListo();

    // de entrada en lista compacta: un renglon por producto
    const filaArroz = screen.getByText("Arroz").closest("li")!;
    expect(within(filaArroz).getByText("Almacén")).toBeInTheDocument();
    expect(within(filaArroz).getByText("Kilos")).toBeInTheDocument();
    expect(screen.getByText("2 productos")).toBeInTheDocument();
  });

  it("se puede pasar a la grilla de recuadros (y volver a la lista)", async () => {
    const user = dibujarComo("VOLUNTARIO");
    await listadoListo();

    expect(screen.getByRole("list", { name: "Productos" })).toHaveClass("lista-filas");
    await user.click(screen.getByText("Grilla"));
    expect(screen.getByRole("list", { name: "Productos" })).toHaveClass("grilla");
    expect(within(screen.getByText("Arroz").closest("article")!).getByText("Kilos")).toBeInTheDocument();

    await user.click(screen.getByText("Lista"));
    expect(screen.getByRole("list", { name: "Productos" })).toHaveClass("lista-filas");
  });

  it("filtra por categoria", async () => {
    const user = dibujarComo("VOLUNTARIO");
    await listadoListo();

    await user.click(screen.getByRole("combobox", { name: "Filtrar por categoría" }));
    await user.click(await screen.findByTitle("Lácteos"));

    await waitFor(() => expect(ultimoPedido()).toEqual({ pagina: 1, limite: 10, categoria: "LACTEOS" }));
  });
});

describe("permisos", () => {
  it("el voluntario solo mira", async () => {
    dibujarComo("VOLUNTARIO");
    await listadoListo();

    expect(screen.queryByRole("button", { name: /Nuevo producto/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Acciones de / })).not.toBeInTheDocument();
  });

  it("el coordinador ve nuevo, editar y borrar", async () => {
    dibujarComo("COORDINADOR");
    await listadoListo();

    expect(screen.getByRole("button", { name: /Nuevo producto/ })).toBeInTheDocument();
    // por la etiqueta (aria-label) y no por rol: getByRole sobre toda la tabla de antd es MUY lento
    expect(screen.getAllByLabelText(/^Acciones de /)).toHaveLength(2);
  });
});

describe("alta y baja", () => {
  it("crea un producto eligiendo categoria y unidad", async () => {
    vi.mocked(crearProducto).mockResolvedValue({ ...arroz, _id: "p3", nombre: "Fideos" });
    const user = dibujarComo("COORDINADOR");
    await listadoListo();

    await user.click(screen.getByRole("button", { name: /Nuevo producto/ }));
    const modal = await screen.findByRole("dialog");
    await user.type(within(modal).getByLabelText("Nombre"), "Fideos");
    await user.click(within(modal).getByRole("combobox", { name: "Categoría" }));
    await user.click(await screen.findByTitle("Almacén"));
    await user.click(within(modal).getByRole("combobox", { name: "Unidad de medida" }));
    await user.click(await screen.findByTitle("Kilos"));
    await user.click(within(modal).getByRole("button", { name: "Guardar" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(crearProducto).toHaveBeenCalledWith({ nombre: "Fideos", categoria: "ALMACEN", unidadMedida: "KG" });
  });

  it("si el nombre ya existe, muestra el error del back en el formulario", async () => {
    vi.mocked(crearProducto).mockRejectedValue(errorDelBack(409, { error: "Ya existe un registro con ese nombre" }));
    const user = dibujarComo("COORDINADOR");
    await listadoListo();

    await user.click(screen.getByRole("button", { name: /Nuevo producto/ }));
    const modal = await screen.findByRole("dialog");
    await user.type(within(modal).getByLabelText("Nombre"), "arroz");
    await user.click(within(modal).getByRole("combobox", { name: "Categoría" }));
    await user.click(await screen.findByTitle("Almacén"));
    await user.click(within(modal).getByRole("combobox", { name: "Unidad de medida" }));
    await user.click(await screen.findByTitle("Kilos"));
    await user.click(within(modal).getByRole("button", { name: "Guardar" }));

    expect(await within(modal).findByText("Ya existe un registro con ese nombre")).toBeInTheDocument();
  });

  it("si no se puede borrar (tiene lotes), muestra el motivo q da el back", async () => {
    vi.mocked(eliminarProducto).mockRejectedValue(
      errorDelBack(409, { error: "No se puede borrar el producto porque tiene lotes registrados" }),
    );
    const user = dibujarComo("COORDINADOR");
    await listadoListo();

    await elegirAccion(user, screen.getAllByLabelText(/^Acciones de /)[0]!, "Eliminar");
    await user.click(await screen.findByRole("button", { name: "Sí, eliminar" }));

    expect(await screen.findByText("No se puede borrar el producto porque tiene lotes registrados")).toBeInTheDocument();
  });
});
