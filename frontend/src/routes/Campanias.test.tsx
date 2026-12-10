// tests de la pantalla de campañas. el back esta simulado (vi.mock de los services)
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import Campanias from "./Campanias";
import { useAuth } from "../hooks/useAuth";
import type { ValorAuth } from "../context/AuthContext";
import type { Rol } from "../services/auth";
import { eliminarCampania, listarCampanias, type Campania } from "../services/campanias";
import { errorDelBack } from "../test/errores";

vi.mock("../services/campanias", async (original) => ({
  ...(await original<typeof import("../services/campanias")>()),
  listarCampanias: vi.fn(),
  eliminarCampania: vi.fn(),
  listarVoluntarios: vi.fn().mockResolvedValue([]),
}));
vi.mock("../hooks/useAuth", () => ({ useAuth: vi.fn() }));

// fechas lejanas: el estado no depende del dia en q se corre el test
const colecta: Campania = {
  _id: "c1",
  nombre: "Colecta en el club",
  descripcion: "Alimentos no perecederos",
  lugar: "Club Atlético Villa Sur",
  fechaInicio: "2099-03-10T00:00:00.000Z",
  fechaFin: "2099-03-12T00:00:00.000Z",
  voluntarios: [
    { _id: "u1", nombre: "Ana Sosa", email: "ana@mail.com" },
    { _id: "u2", nombre: "Beto Díaz", email: "beto@mail.com" },
  ],
};
const vieja: Campania = {
  _id: "c2",
  nombre: "Colecta de invierno",
  lugar: "Plaza Flores",
  fechaInicio: "2020-07-01T00:00:00.000Z",
  fechaFin: "2020-07-01T00:00:00.000Z",
  voluntarios: [],
};

function dibujarComo(rol: Rol) {
  vi.mocked(useAuth).mockReturnValue({
    usuario: { _id: "u1", nombre: "Ana", email: "ana@mail.com", rol },
    cargando: false,
  } as ValorAuth);
  render(
    <MemoryRouter>
      <Campanias />
    </MemoryRouter>,
  );
  return userEvent.setup({ delay: null });
}

async function listadoListo() {
  await screen.findByText("Colecta en el club");
  await waitFor(() => expect(document.querySelector(".ant-spin-spinning")).toBeNull());
}

const fila = (texto: string) => screen.getByText(texto).closest("article")!;
const ultimoPedido = () => vi.mocked(listarCampanias).mock.lastCall?.[0];

beforeEach(() => {
  vi.mocked(listarCampanias).mockResolvedValue({ campanias: [colecta, vieja], total: 2, pagina: 1, limite: 10 });
  vi.mocked(eliminarCampania).mockResolvedValue();
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("listado", () => {
  it("muestra cada campaña con lugar, fechas, estado y voluntarios", async () => {
    dibujarComo("COORDINADOR");
    await listadoListo();

    const primera = fila("Colecta en el club");
    expect(within(primera).getByText("Alimentos no perecederos")).toBeInTheDocument();
    expect(within(primera).getByText("10/03/2099 al 12/03/2099")).toBeInTheDocument();
    expect(within(primera).getByText("Próxima")).toBeInTheDocument();
    expect(within(primera).getByText("Beto Díaz")).toBeInTheDocument();
    // una campaña de un solo dia muestra una sola fecha
    expect(within(fila("Colecta de invierno")).getByText("01/07/2020")).toBeInTheDocument();
    expect(within(fila("Colecta de invierno")).getByText("Finalizada")).toBeInTheDocument();
    expect(within(fila("Colecta de invierno")).getByText("Sin voluntarios")).toBeInTheDocument();
  });

  it("filtrar por estado se lo pide al back", async () => {
    const user = dibujarComo("COORDINADOR");
    await listadoListo();

    await user.click(screen.getByLabelText("Filtrar por estado"));
    await user.click(await screen.findByTitle("En curso"));

    await waitFor(() => expect(ultimoPedido()).toEqual({ pagina: 1, limite: 10, estado: "EN_CURSO" }));
  });
});

describe("permisos", () => {
  it("el voluntario ve 'Mis campañas' y ningun boton", async () => {
    dibujarComo("VOLUNTARIO");
    await listadoListo();

    expect(screen.getByText("Mis campañas")).toBeInTheDocument();
    expect(screen.queryByText("Nueva campaña")).toBeNull();
    expect(screen.queryByLabelText(/^Editar /)).toBeNull();
    expect(screen.queryByLabelText(/^Borrar /)).toBeNull();
  });

  it("si el voluntario no esta en ninguna, se lo dice", async () => {
    vi.mocked(listarCampanias).mockResolvedValue({ campanias: [], total: 0, pagina: 1, limite: 10 });
    dibujarComo("VOLUNTARIO");

    expect(await screen.findByText("No estás asignado a ninguna campaña")).toBeInTheDocument();
  });

  it("el coordinador puede crear, editar y borrar", async () => {
    dibujarComo("COORDINADOR");
    await listadoListo();

    expect(screen.getByText("Campañas")).toBeInTheDocument();
    expect(screen.getByText("Nueva campaña")).toBeInTheDocument();
    expect(screen.getAllByLabelText(/^Editar /)).toHaveLength(2);
    expect(screen.getAllByLabelText(/^Borrar /)).toHaveLength(2);
  });

  it("borrar pide confirmacion, avisa al back y recarga; si falla muestra el error", async () => {
    vi.mocked(eliminarCampania).mockRejectedValueOnce(errorDelBack(404, { error: "No existe la campaña" }));
    const user = dibujarComo("COORDINADOR");
    await listadoListo();

    await user.click(screen.getByLabelText("Borrar Colecta en el club"));
    await user.click(await screen.findByText("Sí, borrar"));

    expect(eliminarCampania).toHaveBeenCalledWith("c1");
    expect(await screen.findByText("No existe la campaña")).toBeInTheDocument();
  });

  it("editar abre el formulario con los datos de la campaña", async () => {
    const user = dibujarComo("COORDINADOR");
    await listadoListo();

    await user.click(screen.getByLabelText("Editar Colecta en el club"));

    const modal = await screen.findByRole("dialog");
    expect(within(modal).getByText("Editar campaña")).toBeInTheDocument();
    expect(within(modal).getByLabelText("Nombre")).toHaveValue("Colecta en el club");
  });
});
