// tests del panel del coordinador. el back esta simulado (vi.mock del service)
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import Panel from "./Panel";
import { obtenerResumenPanel, type ResumenPanel } from "../services/panel";
import { errorDelBack } from "../test/errores";

vi.mock("../services/panel", async (original) => ({
  ...(await original<typeof import("../services/panel")>()),
  obtenerResumenPanel: vi.fn(),
}));

const UN_DIA = 24 * 60 * 60 * 1000;
// una fecha de calendario (00:00 UTC) a n dias de hoy en Argentina
function dia(n: number): string {
  const hoy = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Argentina/Buenos_Aires" }).format(new Date());
  return new Date(new Date(`${hoy}T00:00:00.000Z`).getTime() + n * UN_DIA).toISOString();
}

const leche = { _id: "p2", nombre: "Leche larga vida", categoria: "LACTEOS" as const, unidadMedida: "LITRO" as const };

const resumen: ResumenPanel = {
  productosConStock: 12,
  donacionesDelMes: 8,
  entregasPendientes: 3,
  solicitudesPendientes: 2,
  proximasEntregas: [
    { _id: "e1", organizacion: { _id: "o1", nombre: "Comedor Los Pibes" }, fecha: dia(-2), estado: "PENDIENTE" },
    { _id: "e2", organizacion: { _id: "o2", nombre: "Hogar Santa Ana" }, fecha: dia(0), estado: "PENDIENTE" },
    { _id: "e3", organizacion: { _id: "o3", nombre: "Merendero Rayito de Sol" }, fecha: dia(4), estado: "PENDIENTE" },
  ],
  lotesPorVencer: [{ _id: "l1", producto: leche, cantidadDisponible: 14, fechaVencimiento: dia(1), diasRestantes: 1 }],
  stock: [
    { _id: "p1", nombre: "Arroz", categoria: "ALMACEN", unidadMedida: "KG", disponible: 28.5, vencido: 0, proximoVencimiento: dia(180) },
    { ...leche, disponible: 14, vencido: 16, proximoVencimiento: dia(1) },
  ],
};

function dibujar() {
  render(
    <MemoryRouter>
      <Panel />
    </MemoryRouter>,
  );
}

// el renglon donde esta un texto: una fila de la tabla de stock, o un elemento de la lista de entregas o de lotes
const fila = (texto: string) => screen.getByText(texto).closest("li, tr")! as HTMLElement;

beforeEach(() => {
  vi.mocked(obtenerResumenPanel).mockResolvedValue(resumen);
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("Panel", () => {
  it("muestra los numeros del resumen que manda el back", async () => {
    dibujar();

    await waitFor(() => expect(screen.getByText("Donaciones del mes").closest(".ant-statistic")).toHaveTextContent("8"));
    expect(screen.getByText("Entregas pendientes").closest(".ant-statistic")).toHaveTextContent("3");
    expect(screen.getByText("Lotes por vencer (7 días)").closest(".ant-statistic")).toHaveTextContent("1");
    expect(screen.getByText("Productos con stock").closest(".ant-statistic")).toHaveTextContent("12");
  });

  it("avisa las solicitudes de contraseña pendientes, con un link a la pantalla", async () => {
    dibujar();

    const aviso = await screen.findByText("Hay 2 solicitudes de contraseña pendientes.");
    expect(within(aviso.closest(".ant-alert")!).getByRole("link", { name: "Atender" })).toHaveAttribute("href", "/solicitudes");
  });

  it("sin solicitudes pendientes no hay aviso", async () => {
    vi.mocked(obtenerResumenPanel).mockResolvedValue({ ...resumen, solicitudesPendientes: 0 });
    dibujar();

    await screen.findByText("Comedor Los Pibes");
    expect(screen.queryByText(/solicitudes? de contraseña pendientes?/)).toBeNull();
  });

  it("las proximas entregas dicen cuando: atrasada, hoy o en cuantos dias", async () => {
    dibujar();

    await screen.findByText("Comedor Los Pibes");
    expect(within(fila("Comedor Los Pibes")).getByText("Atrasada")).toBeInTheDocument();
    expect(within(fila("Hogar Santa Ana")).getByText("Hoy")).toBeInTheDocument();
    expect(within(fila("Merendero Rayito de Sol")).getByText("En 4 días")).toBeInTheDocument();
  });

  it("el stock y los lotes por vencer muestran las cantidades con su unidad", async () => {
    dibujar();

    await screen.findByText("Arroz");
    expect(within(fila("Arroz")).getByText("28,5 kg")).toBeInTheDocument();
    expect(within(fila("Arroz")).getByText("-")).toBeInTheDocument();
    const filasLeche = screen.getAllByText("Leche larga vida").map((c) => c.closest("li, tr")! as HTMLElement);
    expect(filasLeche.some((f) => within(f).queryByText("16 litros"))).toBe(true);
    expect(filasLeche.some((f) => within(f).queryByText("Vence mañana"))).toBe(true);
  });

  it("si el back falla, lo dice (y no muestra ceros como si no hubiera nada)", async () => {
    vi.mocked(obtenerResumenPanel).mockRejectedValue(errorDelBack(500, { error: "Error interno del servidor" }));
    dibujar();

    expect(await screen.findByText("Error interno del servidor")).toBeInTheDocument();
    expect(screen.queryByText("Donaciones del mes")).toBeNull();
  });
});
