// tests de la pantalla de organizaciones. el back esta simulado (vi.mock del service) y el usuario logueado tambien
// la logica del listado (pagina, busqueda, recargas) ya esta probada en useListadoPaginado y en Donantes:
// aca pruebo lo propio de organizaciones (permisos, formulario, errores)
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import Organizaciones from "./Organizaciones";
import { useAuth } from "../hooks/useAuth";
import type { ValorAuth } from "../context/AuthContext";
import type { Rol } from "../services/auth";
import {
  actualizarOrganizacion,
  crearOrganizacion,
  eliminarOrganizacion,
  listarOrganizaciones,
  type Organizacion,
} from "../services/organizaciones";
import { errorDelBack } from "../test/errores";

vi.mock("../services/organizaciones", async (original) => ({
  ...(await original<typeof import("../services/organizaciones")>()),
  listarOrganizaciones: vi.fn(),
  crearOrganizacion: vi.fn(),
  actualizarOrganizacion: vi.fn(),
  eliminarOrganizacion: vi.fn(),
}));
vi.mock("../hooks/useAuth", () => ({ useAuth: vi.fn() }));

const comedor: Organizacion = {
  _id: "o1",
  nombre: "Comedor Los Pibes",
  direccion: "Av. Siempre Viva 742",
  telefono: "11 4567-8901",
  personasAsistidas: 120,
};
const merendero: Organizacion = { _id: "o2", nombre: "Merendero Sol", direccion: "Calle 5 123", personasAsistidas: 40 };

function dibujarComo(rol: Rol) {
  vi.mocked(useAuth).mockReturnValue({
    usuario: { _id: "u1", nombre: "Ana", email: "ana@mail.com", rol },
    cargando: false,
  } as ValorAuth);
  render(
    <MemoryRouter>
      <Organizaciones />
    </MemoryRouter>,
  );
  return userEvent.setup({ delay: null });
}

// el listado llego y antd ya saco el velo de "cargando" (con el velo no se puede hacer clic en la tabla)
async function listadoListo() {
  await screen.findByText("Comedor Los Pibes");
  await waitFor(() => expect(document.querySelector(".ant-spin-spinning")).toBeNull());
}

const ultimoPedido = () => vi.mocked(listarOrganizaciones).mock.lastCall?.[0];

beforeEach(() => {
  vi.mocked(listarOrganizaciones).mockResolvedValue({ organizaciones: [comedor, merendero], total: 2, pagina: 1, limite: 10 });
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("listado", () => {
  it("muestra las organizaciones con el total y pide la pagina 1", async () => {
    dibujarComo("VOLUNTARIO");
    await listadoListo();

    expect(screen.getByText("Merendero Sol")).toBeInTheDocument();
    expect(screen.getByText("2 organizaciones")).toBeInTheDocument();
    expect(ultimoPedido()).toEqual({ pagina: 1, limite: 10 });
  });

  it("busca por nombre", async () => {
    const user = dibujarComo("VOLUNTARIO");
    await listadoListo();

    await user.type(screen.getByPlaceholderText("Buscar por nombre"), "pibes");

    await waitFor(() => expect(ultimoPedido()).toEqual({ pagina: 1, limite: 10, busqueda: "pibes" }));
  });
});

describe("permisos", () => {
  it("el voluntario solo mira: no ve nueva, editar ni borrar", async () => {
    dibujarComo("VOLUNTARIO");
    await listadoListo();

    expect(screen.queryByRole("button", { name: /Nueva organización/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Editar/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Borrar/ })).not.toBeInTheDocument();
  });

  it("el coordinador ve nueva, editar y borrar", async () => {
    dibujarComo("COORDINADOR");
    await listadoListo();

    expect(screen.getByRole("button", { name: /Nueva organización/ })).toBeInTheDocument();
    // por la etiqueta (aria-label) y no por rol: getByRole sobre toda la tabla de antd es MUY lento
    expect(screen.getAllByLabelText(/^Editar /)).toHaveLength(2);
    expect(screen.getAllByLabelText(/^Borrar /)).toHaveLength(2);
  });
});

describe("alta, edicion y baja", () => {
  it("crea una organizacion (sin telefono, q es opcional)", async () => {
    vi.mocked(crearOrganizacion).mockResolvedValue({ ...merendero, _id: "o3" });
    const user = dibujarComo("COORDINADOR");
    await listadoListo();

    await user.click(screen.getByRole("button", { name: /Nueva organización/ }));
    const modal = await screen.findByRole("dialog");
    await user.type(within(modal).getByLabelText("Nombre"), "Comedor Norte");
    await user.type(within(modal).getByLabelText("Dirección"), "San Martín 100");
    await user.type(within(modal).getByLabelText("Personas asistidas"), "80");
    await user.click(within(modal).getByRole("button", { name: "Guardar" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(crearOrganizacion).toHaveBeenCalledWith({ nombre: "Comedor Norte", direccion: "San Martín 100", personasAsistidas: 80 });
  });

  it("no deja guardar sin personas asistidas", async () => {
    const user = dibujarComo("COORDINADOR");
    await listadoListo();

    await user.click(screen.getByRole("button", { name: /Nueva organización/ }));
    const modal = await screen.findByRole("dialog");
    await user.type(within(modal).getByLabelText("Nombre"), "Comedor Norte");
    await user.type(within(modal).getByLabelText("Dirección"), "San Martín 100");
    await user.click(within(modal).getByRole("button", { name: "Guardar" }));

    expect(await within(modal).findByText("Ingresá a cuántas personas asiste")).toBeInTheDocument();
    expect(crearOrganizacion).not.toHaveBeenCalled();
  });

  it("edita: el formulario arranca con sus datos y manda los cambios", async () => {
    vi.mocked(actualizarOrganizacion).mockResolvedValue({ ...comedor, personasAsistidas: 150 });
    const user = dibujarComo("COORDINADOR");
    await listadoListo();

    await user.click(screen.getAllByLabelText(/^Editar /)[0]!);
    const modal = await screen.findByRole("dialog");
    const personas = within(modal).getByLabelText("Personas asistidas");
    expect(personas).toHaveValue("120");
    await user.clear(personas);
    await user.type(personas, "150");
    await user.click(within(modal).getByRole("button", { name: "Guardar" }));

    await waitFor(() =>
      expect(actualizarOrganizacion).toHaveBeenCalledWith("o1", {
        nombre: "Comedor Los Pibes",
        direccion: "Av. Siempre Viva 742",
        telefono: "11 4567-8901",
        personasAsistidas: 150,
      }),
    );
  });

  it("si no se puede borrar (tiene entregas), muestra el motivo q da el back", async () => {
    vi.mocked(eliminarOrganizacion).mockRejectedValue(
      errorDelBack(409, { error: "No se puede borrar la organización porque tiene entregas registradas" }),
    );
    const user = dibujarComo("COORDINADOR");
    await listadoListo();

    await user.click(screen.getAllByLabelText(/^Borrar /)[0]!);
    await user.click(await screen.findByRole("button", { name: "Sí, borrar" }));

    expect(await screen.findByText("No se puede borrar la organización porque tiene entregas registradas")).toBeInTheDocument();
    expect(eliminarOrganizacion).toHaveBeenCalledWith("o1");
  });
});
