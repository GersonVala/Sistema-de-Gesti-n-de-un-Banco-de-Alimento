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
  porMes: [
    { mes: "2026-07", donaciones: 0, entregas: 0 },
    { mes: "2026-08", donaciones: 2, entregas: 1 },
    { mes: "2026-09", donaciones: 3, entregas: 2 },
    { mes: "2026-10", donaciones: 5, entregas: 3 },
    { mes: "2026-11", donaciones: 6, entregas: 4 },
    { mes: "2026-12", donaciones: 8, entregas: 1 },
  ],
  organizacionesConMasEntregas: [
    { nombre: "Comedor La Esperanza", entregas: 6 },
    { nombre: "Club Villa Sur", entregas: 3 },
  ],
  productosPorCategoria: [
    { categoria: "ALMACEN", productos: 5 },
    { categoria: "LACTEOS", productos: 1 },
    { categoria: "FRUTAS_Y_VERDURAS", productos: 2 },
    { categoria: "CARNES", productos: 0 },
    { categoria: "BEBIDAS", productos: 2 },
    { categoria: "HIGIENE_Y_LIMPIEZA", productos: 2 },
    { categoria: "OTROS", productos: 0 },
  ],
};

function dibujar() {
  render(
    <MemoryRouter>
      <Panel />
    </MemoryRouter>,
  );
}

// el renglon donde esta un texto: un elemento de una lista (entregas, lotes, barras) o una fila de una tabla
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

  it("los lotes por vencer muestran la cantidad con su unidad y cuando vencen", async () => {
    dibujar();

    await screen.findByText("Leche larga vida");
    expect(within(fila("Leche larga vida")).getByText("14 litros")).toBeInTheDocument();
    expect(within(fila("Leche larga vida")).getByText("Vence mañana")).toBeInTheDocument();
  });

  it("ya no repite el stock (esta en su pantalla): en su lugar van los graficos con los datos del back", async () => {
    dibujar();

    await screen.findByText("Comedor La Esperanza", { selector: ".grafico-barras-nombre" });
    expect(screen.queryByRole("heading", { name: "Stock disponible" })).toBeNull();

    // por mes: los numeros tambien en una tabla para el lector de pantalla
    const tabla = screen.getByRole("table", { name: "Donaciones y entregas por mes" });
    const diciembre = within(tabla).getByText("Diciembre 2026").closest("tr")!;
    expect(within(diciembre).getByText("8")).toBeInTheDocument();

    const organizaciones = screen.getByRole("list", { name: "Organizaciones que más recibieron" });
    expect(within(within(organizaciones).getByText("Comedor La Esperanza").closest("li")!).getByText("6 entregas")).toBeInTheDocument();

    // las categorias con su nombre para personas, y las vacias tambien (se ve q falta)
    const categorias = screen.getByRole("list", { name: "Productos con stock por categoría" });
    expect(within(within(categorias).getByText("Almacén").closest("li")!).getByText("5 productos")).toBeInTheDocument();
    expect(within(within(categorias).getByText("Lácteos").closest("li")!).getByText("1 producto")).toBeInTheDocument();
    expect(within(within(categorias).getByText("Carnes").closest("li")!).getByText("0 productos")).toBeInTheDocument();
  });

  it("si no hubo entregas hechas, lo dice en vez de dibujar un grafico vacio", async () => {
    vi.mocked(obtenerResumenPanel).mockResolvedValue({ ...resumen, organizacionesConMasEntregas: [] });
    dibujar();

    expect(await screen.findByText("Todavía no hay entregas hechas en los últimos 6 meses")).toBeInTheDocument();
    expect(screen.queryByRole("list", { name: "Organizaciones que más recibieron" })).toBeNull();
  });

  it("si el back falla, lo dice (y no muestra ceros como si no hubiera nada)", async () => {
    vi.mocked(obtenerResumenPanel).mockRejectedValue(errorDelBack(500, { error: "Error interno del servidor" }));
    dibujar();

    expect(await screen.findByText("Error interno del servidor")).toBeInTheDocument();
    expect(screen.queryByText("Donaciones del mes")).toBeNull();
  });
});
