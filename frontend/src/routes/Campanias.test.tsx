// tests de la pantalla de campañas. el back esta simulado (vi.mock de los services)
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import Campanias from "./Campanias";
import { useAuth } from "../hooks/useAuth";
import type { ValorAuth } from "../context/AuthContext";
import type { Rol } from "../services/auth";
import { eliminarCampania, listarCampanias, type Campania } from "../services/campanias";
import { errorDelBack } from "../test/errores";
import { elegirAccion } from "../test/acciones";

vi.mock("../services/campanias", async (original) => ({
  ...(await original<typeof import("../services/campanias")>()),
  listarCampanias: vi.fn(),
  eliminarCampania: vi.fn(),
  listarVoluntarios: vi.fn().mockResolvedValue([]),
}));
vi.mock("../hooks/useAuth", () => ({ useAuth: vi.fn() }));

// un dia contado desde hoy (en Argentina), en el formato del back
function diaDesdeHoy(n: number) {
  const hoy = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Argentina/Buenos_Aires" }).format(new Date());
  return new Date(new Date(`${hoy}T00:00:00.000Z`).getTime() + n * 86_400_000).toISOString();
}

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
  cantidadDonaciones: 2,
};
const vieja: Campania = {
  _id: "c2",
  nombre: "Colecta de invierno",
  lugar: "Plaza Flores",
  fechaInicio: "2020-07-01T00:00:00.000Z",
  fechaFin: "2020-07-01T00:00:00.000Z",
  voluntarios: [],
  cantidadDonaciones: 0,
};
// en curso: empezo hace 2 dias y termina en 2 (va por el dia 3 de 5)
const enCurso: Campania = {
  _id: "c3",
  nombre: "Colecta en la escuela",
  lugar: "Escuela N° 12",
  fechaInicio: diaDesdeHoy(-2),
  fechaFin: diaDesdeHoy(2),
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

// la pantalla de donaciones de mentira: muestra lo q le llego al navegar
function DonacionesFalsa() {
  return <p>Llegó a donaciones con {JSON.stringify(useLocation().state)}</p>;
}

describe("donaciones de cada campaña", () => {
  it("cada campaña dice cuantas donaciones recibio", async () => {
    dibujarComo("VOLUNTARIO");
    await listadoListo();

    expect(within(fila("Colecta en el club")).getByRole("link", { name: "2 donaciones recibidas" })).toBeInTheDocument();
    expect(within(fila("Colecta de invierno")).getByText("Todavía no recibió donaciones")).toBeInTheDocument();
  });

  it("una sola donacion se dice en singular", async () => {
    vi.mocked(listarCampanias).mockResolvedValue({
      campanias: [{ ...colecta, cantidadDonaciones: 1 }],
      total: 1,
      pagina: 1,
      limite: 10,
    });
    dibujarComo("COORDINADOR");
    await listadoListo();

    expect(screen.getByRole("link", { name: "1 donación recibida" })).toBeInTheDocument();
  });

  it("el link lleva a donaciones filtradas por esa campaña", async () => {
    vi.mocked(useAuth).mockReturnValue({
      usuario: { _id: "u1", nombre: "Ana", email: "ana@mail.com", rol: "COORDINADOR" },
      cargando: false,
    } as ValorAuth);
    render(
      <MemoryRouter initialEntries={["/campanias"]}>
        <Routes>
          <Route path="/campanias" element={<Campanias />} />
          <Route path="/donaciones" element={<DonacionesFalsa />} />
        </Routes>
      </MemoryRouter>,
    );
    const user = userEvent.setup({ delay: null });
    await listadoListo();

    await user.click(screen.getByRole("link", { name: "2 donaciones recibidas" }));

    expect(
      await screen.findByText(`Llegó a donaciones con ${JSON.stringify({ campania: { _id: "c1", nombre: "Colecta en el club" } })}`),
    ).toBeInTheDocument();
  });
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

  it("ordena la pagina por estado en una sola grilla: primero las en curso, despues las proximas y al final las finalizadas", async () => {
    vi.mocked(listarCampanias).mockResolvedValue({ campanias: [colecta, vieja, enCurso], total: 3, pagina: 1, limite: 10 });
    dibujarComo("COORDINADOR");
    await listadoListo();

    // una sola lista (asi la grilla se llena de punta a punta, sin huecos por seccion)
    expect(screen.getAllByRole("list", { name: "Campañas" })).toHaveLength(1);
    const titulos = screen.getAllByRole("article").map((tarjeta) => within(tarjeta).getByRole("heading").textContent);
    expect(titulos).toEqual(["Colecta en la escuela", "Colecta en el club", "Colecta de invierno"]);
    // la en curso dice en q dia va
    expect(within(fila("Colecta en la escuela")).getByText("Día 3 de 5")).toBeInTheDocument();
    expect(within(fila("Colecta en el club")).queryByText(/^Día /)).toBeNull();
    // la finalizada queda apagada (ya no hay nada q hacer con ella)
    expect(fila("Colecta de invierno")).toHaveClass("tarjeta-apagada");
    expect(fila("Colecta en el club")).not.toHaveClass("tarjeta-apagada");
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
    expect(screen.queryByLabelText(/^Acciones de /)).toBeNull();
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
    expect(screen.getAllByLabelText(/^Acciones de /)).toHaveLength(2);
  });

  it("borrar pide confirmacion, avisa al back y recarga; si falla muestra el error", async () => {
    vi.mocked(eliminarCampania).mockRejectedValueOnce(errorDelBack(404, { error: "No existe la campaña" }));
    const user = dibujarComo("COORDINADOR");
    await listadoListo();

    await elegirAccion(user, screen.getByLabelText("Acciones de Colecta en el club"), "Eliminar");
    await user.click(await screen.findByText("Sí, eliminar"));

    expect(eliminarCampania).toHaveBeenCalledWith("c1");
    expect(await screen.findByText("No existe la campaña")).toBeInTheDocument();
  });

  it("editar abre el formulario con los datos de la campaña", async () => {
    const user = dibujarComo("COORDINADOR");
    await listadoListo();

    await elegirAccion(user, screen.getByLabelText("Acciones de Colecta en el club"), "Editar");

    const modal = await screen.findByRole("dialog");
    expect(within(modal).getByText("Editar campaña")).toBeInTheDocument();
    expect(within(modal).getByLabelText("Nombre")).toHaveValue("Colecta en el club");
  });
});
