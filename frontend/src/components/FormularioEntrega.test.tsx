// tests del formulario para armar una entrega: organizacion, fecha y productos (Form.List)
// los productos se eligen del STOCK (solo los q tienen algo disponible) y se muestra cuanto hay
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import dayjs from "dayjs";
import FormularioEntrega from "./FormularioEntrega";
import { crearEntrega } from "../services/entregas";
import { listarOrganizaciones, type Organizacion } from "../services/organizaciones";
import { listarStock, type StockProducto } from "../services/stock";
import { errorDelBack } from "../test/errores";

vi.mock("../services/entregas", async (original) => ({
  ...(await original<typeof import("../services/entregas")>()),
  crearEntrega: vi.fn(),
}));
vi.mock("../services/organizaciones", async (original) => ({
  ...(await original<typeof import("../services/organizaciones")>()),
  listarOrganizaciones: vi.fn(),
}));
vi.mock("../services/stock", async (original) => ({
  ...(await original<typeof import("../services/stock")>()),
  listarStock: vi.fn(),
}));

const comedor: Organizacion = { _id: "o1", nombre: "Comedor Los Pibes", direccion: "Av. Rivadavia 8450", personasAsistidas: 120 };
const arroz: StockProducto = {
  _id: "p1",
  nombre: "Arroz",
  categoria: "ALMACEN",
  unidadMedida: "KG",
  disponible: 29,
  vencido: 0,
  proximoVencimiento: null,
};
const jabon: StockProducto = { ...arroz, _id: "p3", nombre: "Jabón en pan", categoria: "HIGIENE_Y_LIMPIEZA", unidadMedida: "UNIDAD", disponible: 20 };
// solo vencido: no se puede entregar, no tiene q aparecer para elegir
const manzanas: StockProducto = { ...arroz, _id: "p4", nombre: "Manzanas", categoria: "FRUTAS_Y_VERDURAS", disponible: 0, vencido: 20 };

const onGuardado = vi.fn();
type Usuario = ReturnType<typeof userEvent.setup>;

function dibujar() {
  render(<FormularioEntrega onCerrar={() => {}} onGuardado={onGuardado} />);
  return userEvent.setup({ delay: null });
}

// antd deja en la pagina los desplegables ya abiertos: la opcion q sirve es la del ultimo
async function elegir(user: Usuario, combo: string, opcion: string) {
  await user.click(screen.getByLabelText(combo));
  const opciones = await screen.findAllByTitle(opcion);
  await user.click(opciones.at(-1)!);
}

async function completarProducto(user: Usuario, n: number, producto: string, cantidad: string) {
  await elegir(user, `Producto ${n}`, producto);
  await user.type(screen.getByLabelText(`Cantidad del producto ${n}`), cantidad);
}

const guardar = (user: Usuario) => user.click(screen.getByText("Guardar"));

beforeEach(() => {
  vi.mocked(listarOrganizaciones).mockResolvedValue({ organizaciones: [comedor], total: 1, pagina: 1, limite: 20 });
  vi.mocked(listarStock).mockResolvedValue({ stock: [arroz, jabon, manzanas], total: 3, pagina: 1, limite: 20 });
  vi.mocked(crearEntrega).mockResolvedValue({} as never);
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("FormularioEntrega", () => {
  it("arma la entrega en el formato del back (fecha = hoy si no se cambia)", async () => {
    const user = dibujar();

    await elegir(user, "Organización", "Comedor Los Pibes");
    await completarProducto(user, 1, "Arroz", "7");
    await guardar(user);

    await waitFor(() =>
      expect(crearEntrega).toHaveBeenCalledWith({
        organizacion: "o1",
        fecha: dayjs().format("YYYY-MM-DD"),
        items: [{ producto: "p1", cantidad: 7 }],
      }),
    );
    expect(onGuardado).toHaveBeenCalled();
  });

  it("al elegir un producto muestra cuanto hay disponible, y no ofrece lo q solo tiene vencido", async () => {
    const user = dibujar();

    await user.click(screen.getByLabelText("Producto 1"));
    await screen.findAllByTitle("Arroz");
    expect(screen.queryByTitle("Manzanas")).toBeNull();
    await user.click((await screen.findAllByTitle("Arroz")).at(-1)!);

    expect(screen.getByText("Disponible hoy: 29 kg")).toBeInTheDocument();
  });

  it("no deja pedir mas de lo disponible", async () => {
    const user = dibujar();

    await elegir(user, "Organización", "Comedor Los Pibes");
    await completarProducto(user, 1, "Arroz", "30");
    await guardar(user);

    expect(await screen.findByText("Hay 29 kg disponibles")).toBeInTheDocument();
    expect(crearEntrega).not.toHaveBeenCalled();
  });

  it("lo q va por unidades no acepta decimales", async () => {
    const user = dibujar();

    await elegir(user, "Organización", "Comedor Los Pibes");
    await completarProducto(user, 1, "Jabón en pan", "2,5");
    await guardar(user);

    expect(await screen.findByText("Jabón en pan se cuenta por unidades, la cantidad tiene que ser un número entero")).toBeInTheDocument();
    expect(crearEntrega).not.toHaveBeenCalled();
  });

  it("se pueden agregar y quitar productos, y manda todos", async () => {
    const user = dibujar();

    await elegir(user, "Organización", "Comedor Los Pibes");
    await completarProducto(user, 1, "Arroz", "2,5");
    await user.click(screen.getByText("Agregar producto"));
    await completarProducto(user, 2, "Jabón en pan", "4");
    await guardar(user);

    await waitFor(() => expect(crearEntrega).toHaveBeenCalled());
    expect(vi.mocked(crearEntrega).mock.lastCall?.[0].items).toEqual([
      { producto: "p1", cantidad: 2.5 },
      { producto: "p3", cantidad: 4 },
    ]);
  });

  it("sin completar nada avisa q falta y no manda nada", async () => {
    const user = dibujar();

    await guardar(user);

    expect(await screen.findByText("Elegí la organización")).toBeInTheDocument();
    expect(screen.getByText("Elegí el producto")).toBeInTheDocument();
    expect(screen.getByText("Ingresá la cantidad")).toBeInTheDocument();
    expect(crearEntrega).not.toHaveBeenCalled();
  });

  it("si el back dice q no alcanza el stock (otro lo uso recien), muestra su detalle", async () => {
    vi.mocked(crearEntrega).mockRejectedValue(
      errorDelBack(409, {
        error: "No alcanza el stock para armar la entrega",
        detalles: ["Arroz: hay 5 kg disponibles y se pidieron 7 kg"],
      }),
    );
    const user = dibujar();

    await elegir(user, "Organización", "Comedor Los Pibes");
    await completarProducto(user, 1, "Arroz", "7");
    await guardar(user);

    expect(await screen.findByText("Arroz: hay 5 kg disponibles y se pidieron 7 kg")).toBeInTheDocument();
    expect(onGuardado).not.toHaveBeenCalled();
  });
});
