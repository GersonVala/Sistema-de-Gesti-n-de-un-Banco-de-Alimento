// tests de la pantalla de donaciones. el back esta simulado (vi.mock de los services)
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import Donaciones from "./Donaciones";
import { useAuth } from "../hooks/useAuth";
import type { ValorAuth } from "../context/AuthContext";
import { listarDonaciones, obtenerDonacion, type DetalleDonacion, type ResumenDonacion } from "../services/donaciones";
import { listarDonantes, type Donante } from "../services/donantes";

vi.mock("../services/donaciones", async (original) => ({
  ...(await original<typeof import("../services/donaciones")>()),
  listarDonaciones: vi.fn(),
  obtenerDonacion: vi.fn(),
  registrarDonacion: vi.fn(),
}));
vi.mock("../services/donantes", async (original) => ({
  ...(await original<typeof import("../services/donantes")>()),
  listarDonantes: vi.fn(),
}));
vi.mock("../hooks/useAuth", () => ({ useAuth: vi.fn() }));

// una fecha a N dias de hoy (en Argentina), como la manda el back
function diaDesdeHoy(n: number) {
  const hoy = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Argentina/Buenos_Aires" }).format(new Date());
  return new Date(new Date(`${hoy}T00:00:00.000Z`).getTime() + n * 86_400_000).toISOString();
}

const pedro: Donante = { _id: "dn1", nombre: "Almacén Don Pedro", tipo: "EMPRESA" };
const maria: Donante = { _id: "dn2", nombre: "María Fernández", tipo: "PARTICULAR" };

const reciente: ResumenDonacion = {
  _id: "d1",
  donante: pedro,
  campania: { _id: "c1", nombre: "Colecta en el club" },
  fechaIngreso: "2026-11-28T00:00:00.000Z",
  cantidadLotes: 2,
  proximoVencimiento: diaDesdeHoy(2),
};
const vieja: ResumenDonacion = {
  _id: "d2",
  donante: maria,
  fechaIngreso: "2026-10-05T00:00:00.000Z",
  cantidadLotes: 1,
  proximoVencimiento: diaDesdeHoy(-4),
};

const detalle: DetalleDonacion = {
  _id: "d1",
  donante: pedro,
  fechaIngreso: "2026-11-28T00:00:00.000Z",
  lotes: [
    {
      _id: "l1",
      producto: { _id: "p2", nombre: "Leche", categoria: "LACTEOS", unidadMedida: "LITRO" },
      cantidad: 20,
      cantidadDisponible: 0,
      fechaVencimiento: diaDesdeHoy(2),
    },
    {
      _id: "l2",
      producto: { _id: "p1", nombre: "Arroz", categoria: "ALMACEN", unidadMedida: "KG" },
      cantidad: 12.5,
      cantidadDisponible: 10,
      fechaVencimiento: diaDesdeHoy(30),
    },
  ],
};

// estado: lo q manda otra pantalla al navegar (ej el panel con { nuevo: true })
function dibujar(estado?: unknown) {
  vi.mocked(useAuth).mockReturnValue({
    usuario: { _id: "u1", nombre: "Ana", email: "ana@mail.com", rol: "VOLUNTARIO" },
    cargando: false,
  } as ValorAuth);
  render(
    <MemoryRouter initialEntries={[{ pathname: "/donaciones", state: estado }]}>
      <Donaciones />
    </MemoryRouter>,
  );
  return userEvent.setup({ delay: null });
}

async function listadoListo() {
  await screen.findByText("Almacén Don Pedro");
  await waitFor(() => expect(document.querySelector(".ant-spin-spinning")).toBeNull());
}

const ultimoPedido = () => vi.mocked(listarDonaciones).mock.lastCall?.[0];

beforeEach(() => {
  vi.mocked(listarDonaciones).mockResolvedValue({ donaciones: [reciente, vieja], total: 2, pagina: 1, limite: 10 });
  vi.mocked(obtenerDonacion).mockResolvedValue(detalle);
  vi.mocked(listarDonantes).mockResolvedValue({ donantes: [pedro, maria], total: 2, pagina: 1, limite: 20 });
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("listado", () => {
  it("muestra cada donacion con su donante, fecha, lotes y el aviso del vencimiento mas proximo", async () => {
    dibujar();
    await listadoListo();

    const fila = screen.getByText("Almacén Don Pedro").closest("tr")!;
    // la fecha corta ("28 nov"), con la completa en el tooltip
    expect(fila.querySelector("time")).toHaveAttribute("title", "28/11/2026");
    expect(within(fila).getByText("2")).toBeInTheDocument();
    expect(within(fila).getByText("Vence en 2 días")).toBeInTheDocument();
    expect(within(screen.getByText("María Fernández").closest("tr")!).getByText("Vencido")).toBeInTheDocument();
    expect(screen.getByText("2 donaciones")).toBeInTheDocument();
    expect(ultimoPedido()).toEqual({ pagina: 1, limite: 10 });
  });

  it("muestra de que campaña vino cada donacion (o que no vino de ninguna)", async () => {
    dibujar();
    await listadoListo();

    expect(within(screen.getByText("Almacén Don Pedro").closest("tr")!).getByText("Colecta en el club")).toBeInTheDocument();
    // sin campaña: una raya a la vista y el texto para el lector de pantalla
    expect(within(screen.getByText("María Fernández").closest("tr")!).getByText("Sin campaña")).toBeInTheDocument();
  });

  it("si llega desde una campaña, muestra solo sus donaciones y el filtro se puede quitar", async () => {
    const user = dibujar({ campania: { _id: "c1", nombre: "Colecta en el club" } });
    await listadoListo();

    expect(ultimoPedido()).toEqual({ pagina: 1, limite: 10, campania: "c1" });
    expect(screen.getByText("Campaña: Colecta en el club")).toBeInTheDocument();

    await user.click(screen.getByLabelText("Quitar el filtro de campaña"));

    await waitFor(() => expect(ultimoPedido()).toEqual({ pagina: 1, limite: 10 }));
    expect(screen.queryByText("Campaña: Colecta en el club")).toBeNull();
  });

  it("filtra por donante, buscandolo en el back", async () => {
    const user = dibujar();
    await listadoListo();

    await user.click(screen.getByRole("combobox", { name: "Filtrar por donante" }));
    await user.type(screen.getByRole("combobox", { name: "Filtrar por donante" }), "maría");
    await waitFor(() => expect(vi.mocked(listarDonantes).mock.lastCall?.[0]).toMatchObject({ busqueda: "maría" }));
    await user.click(await screen.findByTitle("María Fernández"));

    await waitFor(() => expect(ultimoPedido()).toEqual({ pagina: 1, limite: 10, donante: "dn2" }));
  });

  it("al desplegar una donacion pide sus lotes y los muestra con su unidad y estado", async () => {
    const user = dibujar();
    await listadoListo();

    const fila = screen.getByText("Almacén Don Pedro").closest("tr")!;
    await user.click(within(fila).getByRole("button", { name: "Ver los lotes de Almacén Don Pedro" }));

    expect(await screen.findByText("Arroz")).toBeInTheDocument();
    expect(obtenerDonacion).toHaveBeenCalledWith("d1");
    const filaArroz = screen.getByText("Arroz").closest("tr")!;
    expect(within(filaArroz).getByText("12,5 kg")).toBeInTheDocument();
    expect(within(filaArroz).getByText("10 kg")).toBeInTheDocument();
    // la leche ya se entrego toda: no importa cuando vence
    expect(within(screen.getByText("Leche").closest("tr")!).getByText("Entregado")).toBeInTheDocument();
  });

  it("todos pueden registrar una donacion", async () => {
    const user = dibujar();
    await listadoListo();

    await user.click(screen.getByRole("button", { name: /Registrar donación/ }));

    const modal = await screen.findByRole("dialog");
    expect(within(modal).getByText("Registrar donación")).toBeInTheDocument();
    expect(within(modal).getByRole("combobox", { name: "Donante" })).toBeInTheDocument();
  });

  it("si llega desde el boton del panel, el formulario ya esta abierto", async () => {
    dibujar({ nuevo: true });

    const modal = await screen.findByRole("dialog");
    expect(within(modal).getByText("Registrar donación")).toBeInTheDocument();
  });
});
