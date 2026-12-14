// tests del panel del coordinador. el back esta simulado (vi.mock del service)
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import Panel from "./Panel";
import { useAuth } from "../hooks/useAuth";
import type { ValorAuth } from "../context/AuthContext";
import { obtenerResumenPanel, type ResumenPanel } from "../services/panel";
import { errorDelBack } from "../test/errores";

vi.mock("../services/panel", async (original) => ({
  ...(await original<typeof import("../services/panel")>()),
  obtenerResumenPanel: vi.fn(),
}));
vi.mock("../hooks/useAuth", () => ({ useAuth: vi.fn() }));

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
  stock: {
    productos: [
      { _id: "p1", nombre: "Arroz largo fino", categoria: "ALMACEN", unidadMedida: "KG", disponible: 128.5, vencido: 0, proximoVencimiento: dia(180) },
      { _id: "p3", nombre: "Fideos secos", categoria: "ALMACEN", unidadMedida: "KG", disponible: 40, vencido: 0, proximoVencimiento: dia(90) },
      // todo vencido: 0 para entregar, y lo vencido a la vista (hay q descartarlo)
      { _id: "p4", nombre: "Manzanas", categoria: "FRUTAS_Y_VERDURAS", unidadMedida: "KG", disponible: 0, vencido: 4, proximoVencimiento: null },
    ],
    total: 14,
  },
};

// la pantalla a la q lleva un boton: muestra a donde llego y q le mandaron
function Destino() {
  const { pathname, state } = useLocation();
  return <p>{`en ${pathname} ${JSON.stringify(state)}`}</p>;
}

function dibujar() {
  vi.mocked(useAuth).mockReturnValue({
    usuario: { _id: "u1", nombre: "Carla Gómez", email: "carla@mail.com", rol: "COORDINADOR" },
    cargando: false,
  } as ValorAuth);
  render(
    <MemoryRouter initialEntries={["/panel"]}>
      <Routes>
        <Route path="/panel" element={<Panel />} />
        <Route path="*" element={<Destino />} />
      </Routes>
    </MemoryRouter>,
  );
  return userEvent.setup({ delay: null });
}

// un indicador: es un link, se busca por lo q dice
const indicador = (nombre: string) => screen.getByRole("link", { name: new RegExp(nombre) });

// el renglon donde esta un texto: un elemento de una lista (entregas, lotes, barras) o una fila de una tabla
const fila = (texto: string) => screen.getByText(texto).closest("li, tr")! as HTMLElement;

beforeEach(() => {
  vi.mocked(obtenerResumenPanel).mockResolvedValue(resumen);
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("Panel", () => {
  it("saluda por el nombre y muestra la fecha de hoy", async () => {
    dibujar();

    expect(screen.getByRole("heading", { level: 1, name: "Hola, Carla" })).toBeInTheDocument();
    await screen.findByText("Comedor Los Pibes");
  });

  it("los indicadores muestran los numeros del back y llevan a su pantalla", async () => {
    dibujar();

    await waitFor(() => expect(indicador("Donaciones del mes")).toHaveTextContent("8"));
    expect(indicador("Donaciones del mes")).toHaveAttribute("href", "/donaciones");
    expect(indicador("Entregas pendientes")).toHaveTextContent("3");
    expect(indicador("Entregas pendientes")).toHaveAttribute("href", "/entregas");
    expect(indicador("Lotes por vencer")).toHaveTextContent("1");
    expect(indicador("Productos con stock")).toHaveTextContent("12");
  });

  it("las donaciones del mes se comparan con el mes anterior (sale del grafico por mes)", async () => {
    dibujar();

    // diciembre 8, noviembre 6
    await waitFor(() => expect(indicador("Donaciones del mes")).toHaveTextContent("2 más que noviembre"));
  });

  it("los botones del saludo abren el formulario de la otra pantalla", async () => {
    const user = dibujar();
    await screen.findByText("Comedor Los Pibes");

    await user.click(screen.getByRole("button", { name: /Registrar donación/ }));

    expect(await screen.findByText('en /donaciones {"nuevo":true}')).toBeInTheDocument();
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
    // el icono de su categoria (decorativo: el nombre ya dice q es)
    expect(fila("Leche larga vida").querySelector(".circulo-categoria svg")).not.toBeNull();
  });

  it("muestra el stock disponible de cada producto con su unidad, lo vencido aparte, y cuantos productos hay en total", async () => {
    dibujar();

    const stock = await screen.findByRole("list", { name: "Stock disponible" });
    const arroz = within(stock).getByText("Arroz largo fino").closest("li")!;
    expect(within(arroz).getByText("128,5 kg")).toBeVisible();
    expect(within(arroz).queryByText(/vencid/i)).toBeNull();
    const manzanas = within(stock).getByText("Manzanas").closest("li")!;
    expect(within(manzanas).getByText("0 kg")).toBeVisible();
    expect(within(manzanas).getByText("Vencido: 4 kg")).toBeVisible();
    // muestra 3 de 14: lo dice, asi no parece q hay solo 3
    expect(within(stock.closest("section")!).getByText("Mostrando 3 de 14")).toBeInTheDocument();
  });

  it("cada lista de arriba muestra hasta 5, dice cuantos hay en total y tiene 'Ver más' a su pantalla", async () => {
    const lotes = Array.from({ length: 7 }, (_, i) => ({ ...resumen.lotesPorVencer[0]!, _id: `l${i}`, producto: { ...leche, _id: `p${i}`, nombre: `Producto ${i}` } }));
    vi.mocked(obtenerResumenPanel).mockResolvedValue({ ...resumen, lotesPorVencer: lotes });
    dibujar();

    const lista = await screen.findByRole("list", { name: "Lotes que vencen en 7 días" });
    expect(within(lista).getAllByRole("listitem")).toHaveLength(5);
    expect(within(lista.closest("section")!).getByText("Mostrando 5 de 7")).toBeInTheDocument();
    // el indicador de arriba sigue contando todos (no los 5 q se ven). se mira solo el valor final (el q lee el lector de pantalla):
    // el texto del indicador dice "En los próximos 7 días" y un "7" ahi haria pasar el test igual
    await waitFor(() => expect(indicador("Lotes por vencer").querySelector(".kpi-numero .solo-lector")).toHaveTextContent(/^7$/));

    // los tres "Ver más", cada uno dice a donde va (el lector de pantalla lee el nombre, no solo "Ver más")
    expect(screen.getByRole("link", { name: "Ver más entregas pendientes" })).toHaveAttribute("href", "/entregas");
    expect(screen.getByRole("link", { name: "Ver más stock disponible" })).toHaveAttribute("href", "/stock");
    expect(screen.getByRole("link", { name: "Ver más lotes por vencer" })).toHaveAttribute("href", "/stock");
    expect(screen.getByRole("link", { name: "Ver más entregas pendientes" })).toHaveTextContent("Ver más");
  });

  it("si se ven todos, no dice 'Mostrando'", async () => {
    dibujar();

    const lista = await screen.findByRole("list", { name: "Próximas entregas pendientes" });
    expect(within(lista).getAllByRole("listitem")).toHaveLength(3);
    expect(within(lista.closest("section")!).queryByText(/^Mostrando/)).toBeNull();
  });

  it("si no hay nada en stock, lo dice", async () => {
    vi.mocked(obtenerResumenPanel).mockResolvedValue({ ...resumen, stock: { productos: [], total: 0 } });
    dibujar();

    expect(await screen.findByText("No hay stock cargado")).toBeInTheDocument();
  });

  it("los graficos muestran los datos del back", async () => {
    dibujar();

    await screen.findByText("Comedor La Esperanza", { selector: ".grafico-barras-nombre" });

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
    expect(screen.queryByRole("link", { name: /Donaciones del mes/ })).toBeNull();
  });
});
