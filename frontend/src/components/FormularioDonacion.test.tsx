// tests del formulario para registrar una donacion con sus lotes (Form.List: filas q se agregan y quitan)
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import dayjs from "dayjs";
import FormularioDonacion from "./FormularioDonacion";
import { registrarDonacion } from "../services/donaciones";
import { listarDonantes, type Donante } from "../services/donantes";
import { listarProductos, type Producto } from "../services/productos";
import { listarCampanias, type Campania } from "../services/campanias";
import { errorDelBack } from "../test/errores";

vi.mock("../services/donaciones", async (original) => ({
  ...(await original<typeof import("../services/donaciones")>()),
  registrarDonacion: vi.fn(),
}));
vi.mock("../services/donantes", async (original) => ({
  ...(await original<typeof import("../services/donantes")>()),
  listarDonantes: vi.fn(),
}));
vi.mock("../services/campanias", async (original) => ({
  ...(await original<typeof import("../services/campanias")>()),
  listarCampanias: vi.fn(),
}));
vi.mock("../services/productos", async (original) => ({
  ...(await original<typeof import("../services/productos")>()),
  listarProductos: vi.fn(),
}));

const pedro: Donante = { _id: "dn1", nombre: "Almacén Don Pedro", tipo: "EMPRESA" };
const arroz: Producto = { _id: "p1", nombre: "Arroz", categoria: "ALMACEN", unidadMedida: "KG" };
const jabon: Producto = { _id: "p3", nombre: "Jabón en pan", categoria: "HIGIENE_Y_LIMPIEZA", unidadMedida: "UNIDAD" };

const club: Campania = {
  _id: "c1",
  nombre: "Colecta en el club",
  lugar: "Club Villa Sur",
  fechaInicio: "2020-01-01T00:00:00.000Z",
  fechaFin: "2099-01-01T00:00:00.000Z",
  voluntarios: [],
};
const hoy = () => dayjs().format("YYYY-MM-DD");

const onGuardado = vi.fn();

function dibujar() {
  render(<FormularioDonacion onCerrar={() => {}} onGuardado={onGuardado} />);
  return userEvent.setup({ delay: null });
}

type Usuario = ReturnType<typeof userEvent.setup>;

// antd deja en la pagina los desplegables q ya se abrieron (ej el del lote 1):
// la opcion q sirve es la del ultimo desplegable, el q se acaba de abrir
// (busco por la etiqueta y no por rol: getByRole recorre toda la pagina calculando q es visible y es lento)
async function elegir(user: Usuario, combo: string, opcion: string) {
  await user.click(screen.getByLabelText(combo));
  const opciones = await screen.findAllByTitle(opcion);
  await user.click(opciones.at(-1)!);
}

// completa el lote N (contando desde 1, como lo ve la persona)
async function completarLote(user: Usuario, n: number, producto: string, cantidad: string, vence: string) {
  await elegir(user, `Producto del lote ${n}`, producto);
  await user.type(screen.getByLabelText(`Cantidad del lote ${n}`), cantidad);
  await user.type(screen.getByLabelText(`Vencimiento del lote ${n}`), `${vence}{enter}`);
}

const guardar = (user: Usuario) => user.click(screen.getByText("Guardar"));

beforeEach(() => {
  vi.mocked(listarDonantes).mockResolvedValue({ donantes: [pedro], total: 1, pagina: 1, limite: 20 });
  vi.mocked(listarProductos).mockResolvedValue({ productos: [arroz, jabon], total: 2, pagina: 1, limite: 20 });
  vi.mocked(registrarDonacion).mockResolvedValue({} as never);
  vi.mocked(listarCampanias).mockResolvedValue({ campanias: [], total: 0, pagina: 1, limite: 50 });
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("FormularioDonacion", () => {
  it("registra la donacion con sus lotes en el formato del back (fecha de ingreso = hoy si no se cambia)", async () => {
    const user = dibujar();

    await elegir(user, "Donante", "Almacén Don Pedro");
    await completarLote(user, 1, "Arroz", "12,5", "30/06/2027");
    await guardar(user);

    await waitFor(() =>
      expect(registrarDonacion).toHaveBeenCalledWith({
        donante: "dn1",
        fechaIngreso: dayjs().format("YYYY-MM-DD"),
        lotes: [{ producto: "p1", cantidad: 12.5, fechaVencimiento: "2027-06-30" }],
      }),
    );
    expect(onGuardado).toHaveBeenCalled();
  });

  it("ofrece las campañas activas el dia de ingreso y manda la elegida", async () => {
    vi.mocked(listarCampanias).mockResolvedValue({ campanias: [club], total: 1, pagina: 1, limite: 50 });
    const user = dibujar();
    await waitFor(() => expect(listarCampanias).toHaveBeenCalledWith({ pagina: 1, limite: 50, fecha: hoy() }));

    await elegir(user, "Donante", "Almacén Don Pedro");
    await elegir(user, "Campaña", "Colecta en el club");
    await completarLote(user, 1, "Arroz", "5", "30/06/2027");
    await guardar(user);

    await waitFor(() => expect(registrarDonacion).toHaveBeenCalled());
    expect(vi.mocked(registrarDonacion).mock.lastCall?.[0]).toMatchObject({ campania: "c1" });
  });

  it("si se cambia la fecha a un dia en que la campaña elegida no estaba activa, la campaña se saca", async () => {
    // hoy esta activa; el 01/12/2026 no hay ninguna
    vi.mocked(listarCampanias).mockImplementation(async ({ fecha }) =>
      fecha === hoy() ? { campanias: [club], total: 1, pagina: 1, limite: 50 } : { campanias: [], total: 0, pagina: 1, limite: 50 },
    );
    const user = dibujar();

    await elegir(user, "Donante", "Almacén Don Pedro");
    await elegir(user, "Campaña", "Colecta en el club");
    await completarLote(user, 1, "Arroz", "5", "30/06/2027");
    await user.clear(screen.getByLabelText("Fecha de ingreso"));
    await user.type(screen.getByLabelText("Fecha de ingreso"), "01/12/2026{enter}");
    await waitFor(() => expect(vi.mocked(listarCampanias).mock.lastCall?.[0].fecha).toBe("2026-12-01"));
    await guardar(user);

    await waitFor(() => expect(registrarDonacion).toHaveBeenCalled());
    expect(vi.mocked(registrarDonacion).mock.lastCall?.[0]).not.toHaveProperty("campania");
  });

  it("muestra la unidad del producto elegido al lado de la cantidad", async () => {
    const user = dibujar();

    await elegir(user, "Producto del lote 1", "Arroz");

    expect(screen.getByText("kg")).toBeInTheDocument();
  });

  it("se pueden agregar y quitar lotes, pero siempre queda al menos uno", async () => {
    const user = dibujar();
    // con un solo lote, el boton de quitar esta deshabilitado y oculto (queda en su lugar para q las filas no se muevan)
    expect(screen.getByLabelText("Quitar lote 1")).toBeDisabled();
    expect(screen.getByLabelText("Quitar lote 1")).not.toBeVisible();

    await user.click(screen.getByText("Agregar lote"));
    expect(screen.getByLabelText("Producto del lote 2")).toBeInTheDocument();

    await user.click(screen.getByLabelText("Quitar lote 2"));
    expect(screen.queryByLabelText("Producto del lote 2")).toBeNull();
  });

  it("manda todos los lotes cargados", async () => {
    const user = dibujar();

    await elegir(user, "Donante", "Almacén Don Pedro");
    await completarLote(user, 1, "Arroz", "10", "30/06/2027");
    await user.click(screen.getByText("Agregar lote"));
    await completarLote(user, 2, "Jabón en pan", "24", "01/03/2028");
    await guardar(user);

    await waitFor(() => expect(registrarDonacion).toHaveBeenCalled());
    expect(vi.mocked(registrarDonacion).mock.lastCall?.[0].lotes).toEqual([
      { producto: "p1", cantidad: 10, fechaVencimiento: "2027-06-30" },
      { producto: "p3", cantidad: 24, fechaVencimiento: "2028-03-01" },
    ]);
  });

  it("sin completar nada avisa q falta en cada campo y no manda nada", async () => {
    const user = dibujar();

    await guardar(user);

    expect(await screen.findByText("Elegí el donante")).toBeInTheDocument();
    expect(screen.getByText("Elegí el producto")).toBeInTheDocument();
    expect(screen.getByText("Ingresá la cantidad")).toBeInTheDocument();
    expect(screen.getByText("Elegí la fecha de vencimiento")).toBeInTheDocument();
    expect(registrarDonacion).not.toHaveBeenCalled();
  });

  it("un producto q se cuenta por unidades no acepta decimales", async () => {
    const user = dibujar();

    await elegir(user, "Donante", "Almacén Don Pedro");
    await completarLote(user, 1, "Jabón en pan", "2,5", "30/06/2027");
    await guardar(user);

    expect(await screen.findByText("Jabón en pan se cuenta por unidades, la cantidad tiene que ser un número entero")).toBeInTheDocument();
    expect(registrarDonacion).not.toHaveBeenCalled();
  });

  it("si el back rechaza, muestra sus mensajes (con el numero de lote)", async () => {
    vi.mocked(registrarDonacion).mockRejectedValue(
      errorDelBack(400, {
        error: "Los datos enviados no son válidos",
        detalles: ["Lote 1: La fecha de vencimiento no puede ser anterior a la fecha de ingreso"],
      }),
    );
    const user = dibujar();

    await elegir(user, "Donante", "Almacén Don Pedro");
    await completarLote(user, 1, "Arroz", "5", "30/06/2027");
    await guardar(user);

    expect(
      await screen.findByText("Lote 1: La fecha de vencimiento no puede ser anterior a la fecha de ingreso"),
    ).toBeInTheDocument();
    expect(onGuardado).not.toHaveBeenCalled();
  });
});
