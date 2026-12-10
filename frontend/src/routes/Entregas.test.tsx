// tests de la pantalla de entregas. el back esta simulado (vi.mock de los services)
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import Entregas from "./Entregas";
import { useAuth } from "../hooks/useAuth";
import type { ValorAuth } from "../context/AuthContext";
import type { Rol } from "../services/auth";
import {
  cambiarEstadoEntrega,
  listarEntregas,
  obtenerEntrega,
  type DetalleEntrega,
  type ResumenEntrega,
} from "../services/entregas";
import { listarOrganizaciones, type Organizacion } from "../services/organizaciones";
import { errorDelBack } from "../test/errores";

vi.mock("../services/entregas", async (original) => ({
  ...(await original<typeof import("../services/entregas")>()),
  listarEntregas: vi.fn(),
  obtenerEntrega: vi.fn(),
  crearEntrega: vi.fn(),
  cambiarEstadoEntrega: vi.fn(),
}));
vi.mock("../services/organizaciones", async (original) => ({
  ...(await original<typeof import("../services/organizaciones")>()),
  listarOrganizaciones: vi.fn(),
}));
vi.mock("../hooks/useAuth", () => ({ useAuth: vi.fn() }));

const comedor: Organizacion = { _id: "o1", nombre: "Comedor Los Pibes", direccion: "Av. Rivadavia 8450", personasAsistidas: 120 };
const merendero: Organizacion = { _id: "o2", nombre: "Merendero Rayito", direccion: "Ñandú 1320", personasAsistidas: 65 };

const pendiente: ResumenEntrega = {
  _id: "e1",
  organizacion: comedor,
  fecha: "2026-12-20T00:00:00.000Z",
  estado: "PENDIENTE",
  cantidadProductos: 2,
};
const entregada: ResumenEntrega = {
  _id: "e2",
  organizacion: merendero,
  fecha: "2026-12-01T00:00:00.000Z",
  estado: "ENTREGADA",
  cantidadProductos: 1,
};

const detalle: DetalleEntrega = {
  ...pendiente,
  items: [
    {
      lote: {
        _id: "l1",
        fechaVencimiento: "2027-01-15T00:00:00.000Z",
        producto: { _id: "p1", nombre: "Arroz", categoria: "ALMACEN", unidadMedida: "KG" },
      },
      cantidad: 7,
    },
  ],
};

// estado: lo q manda otra pantalla al navegar (ej el panel con { nuevo: true })
function dibujarComo(rol: Rol, estado?: unknown) {
  vi.mocked(useAuth).mockReturnValue({
    usuario: { _id: "u1", nombre: "Ana", email: "ana@mail.com", rol },
    cargando: false,
  } as ValorAuth);
  render(
    <MemoryRouter initialEntries={[{ pathname: "/entregas", state: estado }]}>
      <Entregas />
    </MemoryRouter>,
  );
  return userEvent.setup({ delay: null });
}

async function listadoListo() {
  await screen.findByText("Comedor Los Pibes");
  await waitFor(() => expect(document.querySelector(".ant-spin-spinning")).toBeNull());
}

const fila = (texto: string) => screen.getByText(texto).closest("tr")!;
const ultimoPedido = () => vi.mocked(listarEntregas).mock.lastCall?.[0];

beforeEach(() => {
  vi.mocked(listarEntregas).mockResolvedValue({ entregas: [pendiente, entregada], total: 2, pagina: 1, limite: 10 });
  vi.mocked(obtenerEntrega).mockResolvedValue(detalle);
  vi.mocked(cambiarEstadoEntrega).mockResolvedValue(detalle);
  vi.mocked(listarOrganizaciones).mockResolvedValue({ organizaciones: [comedor, merendero], total: 2, pagina: 1, limite: 20 });
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("listado", () => {
  it("muestra cada entrega con su organizacion, fecha, estado y cuantos productos lleva", async () => {
    dibujarComo("VOLUNTARIO");
    await listadoListo();

    // la fecha corta ("20 dic"), con la completa en el tooltip
    expect(fila("Comedor Los Pibes").querySelector("time")).toHaveAttribute("title", "20/12/2026");
    expect(within(fila("Comedor Los Pibes")).getByText("Pendiente")).toBeInTheDocument();
    expect(within(fila("Comedor Los Pibes")).getByText("2")).toBeInTheDocument();
    expect(within(fila("Merendero Rayito")).getByText("Entregada")).toBeInTheDocument();
    expect(screen.getByText("2 entregas")).toBeInTheDocument();
  });

  it("filtra por estado", async () => {
    const user = dibujarComo("VOLUNTARIO");
    await listadoListo();

    // los estados a la vista (no en un desplegable): se cambia de uno a otro con un toque
    await user.click(screen.getByText("Canceladas"));

    await waitFor(() => expect(ultimoPedido()).toEqual({ pagina: 1, limite: 10, estado: "CANCELADA" }));
  });

  it("al desplegar una entrega muestra de q lote sale cada producto", async () => {
    const user = dibujarComo("VOLUNTARIO");
    await listadoListo();

    await user.click(within(fila("Comedor Los Pibes")).getByRole("button", { name: "Ver los productos de Comedor Los Pibes" }));

    const filaArroz = (await screen.findByText("Arroz")).closest("tr")!;
    expect(obtenerEntrega).toHaveBeenCalledWith("e1");
    expect(within(filaArroz).getByText("7 kg")).toBeInTheDocument();
    expect(within(filaArroz).getByText("15/01/2027")).toBeInTheDocument();
  });
});

describe("permisos y estados", () => {
  it("el voluntario solo mira", async () => {
    dibujarComo("VOLUNTARIO");
    await listadoListo();

    expect(screen.queryByText("Nueva entrega")).toBeNull();
    expect(screen.queryByLabelText(/^Marcar entregada/)).toBeNull();
    expect(screen.queryByLabelText(/^Más acciones de/)).toBeNull();
  });

  it("el coordinador puede crear, y cambiar el estado solo de las pendientes", async () => {
    dibujarComo("COORDINADOR");
    await listadoListo();

    expect(screen.getByText("Nueva entrega")).toBeInTheDocument();
    expect(screen.getAllByLabelText(/^Marcar entregada/)).toHaveLength(1);
    expect(screen.getAllByLabelText(/^Más acciones de/)).toHaveLength(1);
    expect(within(fila("Merendero Rayito")).queryByLabelText(/^Marcar entregada/)).toBeNull();
  });

  it("marcar como entregada avisa al back y recarga el listado", async () => {
    const user = dibujarComo("COORDINADOR");
    await listadoListo();
    const pedidosAntes = vi.mocked(listarEntregas).mock.calls.length;

    await user.click(screen.getByLabelText("Marcar entregada a Comedor Los Pibes"));
    await user.click(await screen.findByText("Sí, marcar entregada"));

    await waitFor(() => expect(cambiarEstadoEntrega).toHaveBeenCalledWith("e1", "ENTREGADA"));
    await waitFor(() => expect(vi.mocked(listarEntregas).mock.calls.length).toBeGreaterThan(pedidosAntes));
  });

  it("cancelar pide confirmacion y, si el back no deja, muestra su mensaje", async () => {
    vi.mocked(cambiarEstadoEntrega).mockRejectedValue(
      errorDelBack(409, { error: "La entrega ya está cancelada y no se puede cambiar" }),
    );
    const user = dibujarComo("COORDINADOR");
    await listadoListo();

    await user.click(screen.getByLabelText("Más acciones de Comedor Los Pibes"));
    await user.click(await screen.findByRole("menuitem", { name: "Cancelar entrega" }));
    await user.click(await screen.findByText("Sí, cancelar"));

    expect(cambiarEstadoEntrega).toHaveBeenCalledWith("e1", "CANCELADA");
    expect(await screen.findByText("La entrega ya está cancelada y no se puede cambiar")).toBeInTheDocument();
  });

  it("si llega desde el boton del panel, el formulario de nueva entrega ya esta abierto", async () => {
    dibujarComo("COORDINADOR", { nuevo: true });

    const modal = await screen.findByRole("dialog");
    expect(within(modal).getByText("Nueva entrega")).toBeInTheDocument();
  });
});
