// tests de la pantalla de stock (solo lectura). el back esta simulado
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import Stock from "./Stock";
import { listarStock, lotesPorVencer, type LotePorVencer, type StockProducto } from "../services/stock";
import { errorDeConexion } from "../test/errores";

vi.mock("../services/stock", async (original) => ({
  ...(await original<typeof import("../services/stock")>()),
  listarStock: vi.fn(),
  lotesPorVencer: vi.fn(),
}));

// una fecha a N dias de hoy (en Argentina), como la manda el back
function diaDesdeHoy(n: number) {
  const hoy = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Argentina/Buenos_Aires" }).format(new Date());
  return new Date(new Date(`${hoy}T00:00:00.000Z`).getTime() + n * 86_400_000).toISOString();
}

const arroz: StockProducto = {
  _id: "p1",
  nombre: "Arroz",
  categoria: "ALMACEN",
  unidadMedida: "KG",
  disponible: 14,
  vencido: 2.5,
  proximoVencimiento: diaDesdeHoy(8),
};
const leche: StockProducto = {
  _id: "p2",
  nombre: "Leche",
  categoria: "LACTEOS",
  unidadMedida: "LITRO",
  disponible: 26,
  vencido: 0,
  proximoVencimiento: diaDesdeHoy(0),
};

const porVencer: LotePorVencer[] = [
  {
    _id: "l1",
    producto: { _id: "p2", nombre: "Leche", categoria: "LACTEOS", unidadMedida: "LITRO" },
    cantidadDisponible: 20,
    fechaVencimiento: diaDesdeHoy(0),
    diasRestantes: 0,
  },
  {
    _id: "l2",
    producto: { _id: "p3", nombre: "Yogur", categoria: "LACTEOS", unidadMedida: "UNIDAD" },
    cantidadDisponible: 1,
    fechaVencimiento: diaDesdeHoy(3),
    diasRestantes: 3,
  },
];

function dibujar() {
  render(
    <MemoryRouter>
      <Stock />
    </MemoryRouter>,
  );
  return userEvent.setup({ delay: null });
}

async function listadoListo() {
  await screen.findByText("Arroz");
  await waitFor(() => expect(document.querySelector(".ant-spin-spinning")).toBeNull());
}

beforeEach(() => {
  vi.mocked(listarStock).mockResolvedValue({ stock: [arroz, leche], total: 2, pagina: 1, limite: 10 });
  vi.mocked(lotesPorVencer).mockResolvedValue({ dias: 7, lotes: porVencer });
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("Stock", () => {
  it("muestra por producto lo disponible y lo vencido con su unidad", async () => {
    dibujar();
    await listadoListo();

    const filaArroz = screen.getByText("Arroz").closest("tr")!;
    expect(within(filaArroz).getByText("Almacén")).toBeInTheDocument();
    expect(within(filaArroz).getByText("14 kg")).toBeInTheDocument();
    expect(within(filaArroz).getByText("2,5 kg")).toBeInTheDocument();
    expect(within(filaArroz).getByText("Vence en 8 días")).toBeInTheDocument();
    // sin nada vencido no muestra "0 litros": una raya gris (y el lector de pantalla oye "Nada vencido")
    const filaLeche = screen.getByText("Leche", { selector: "td" }).closest("tr")!;
    expect(within(filaLeche).getByText("26 litros")).toBeInTheDocument();
    expect(within(filaLeche).getByText("Nada vencido")).toHaveClass("solo-lector");
    expect(screen.getByText("2 productos")).toBeInTheDocument();
  });

  it("filtra por categoria", async () => {
    const user = dibujar();
    await listadoListo();

    await user.click(screen.getByLabelText("Filtrar por categoría"));
    await user.click(await screen.findByTitle("Lácteos"));

    await waitFor(() =>
      expect(vi.mocked(listarStock).mock.lastCall?.[0]).toEqual({ pagina: 1, limite: 10, categoria: "LACTEOS" }),
    );
  });

  it("avisa arriba q lotes vencen en los proximos 7 dias, el mas urgente primero", async () => {
    dibujar();

    const aviso = await screen.findByRole("alert");
    expect(within(aviso).getByText("2 lotes vencen en los próximos 7 días")).toBeInTheDocument();
    // cada lote en un recuadro chico: el producto, cuanto queda y cuando vence
    const leche = within(aviso).getByText("Leche").closest("li")!;
    expect(within(leche).getByText("20 litros")).toBeVisible();
    expect(within(leche).getByText("Vence hoy")).toBeInTheDocument();
    const yogur = within(aviso).getByText("Yogur").closest("li")!;
    expect(within(yogur).getByText("1 unidad")).toBeVisible();
    expect(within(yogur).getByText("Vence en 3 días")).toBeInTheDocument();
    // el mas urgente primero
    expect(within(aviso).getAllByRole("listitem")[0]).toBe(leche);
  });

  it("si no vence nada pronto, no hay aviso", async () => {
    vi.mocked(lotesPorVencer).mockResolvedValue({ dias: 7, lotes: [] });
    dibujar();
    await listadoListo();

    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("si no se pueden traer los lotes por vencer, lo dice (no lo esconde)", async () => {
    vi.mocked(lotesPorVencer).mockRejectedValue(errorDeConexion());
    dibujar();

    expect(await screen.findByText(/No se pudieron revisar los vencimientos/)).toBeInTheDocument();
  });
});
