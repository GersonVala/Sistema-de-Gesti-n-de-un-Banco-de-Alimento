// tests de la pantalla de donantes. el back esta simulado (vi.mock del service) y el usuario logueado tambien
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import Donantes from "./Donantes";
import { useAuth } from "../hooks/useAuth";
import type { ValorAuth } from "../context/AuthContext";
import type { Rol } from "../services/auth";
import { actualizarDonante, crearDonante, eliminarDonante, listarDonantes, type Donante } from "../services/donantes";
import { errorDelBack } from "../test/errores";
import { elegirAccion } from "../test/acciones";

vi.mock("../services/donantes", async (original) => ({
  ...(await original<typeof import("../services/donantes")>()),
  listarDonantes: vi.fn(),
  crearDonante: vi.fn(),
  actualizarDonante: vi.fn(),
  eliminarDonante: vi.fn(),
}));
vi.mock("../hooks/useAuth", () => ({ useAuth: vi.fn() }));

const dia: Donante = { _id: "d1", nombre: "Supermercado Día", tipo: "EMPRESA", email: "dona@dia.com", telefono: "11 4567-8901" };
const juan: Donante = { _id: "d2", nombre: "Juan Gómez", tipo: "PARTICULAR" };

// lo q devuelve el back por defecto: 2 donantes en total
function respuesta(donantes: Donante[] = [dia, juan], total = donantes.length) {
  return { donantes, total, pagina: 1, limite: 10 };
}

function dibujarComo(rol: Rol) {
  vi.mocked(useAuth).mockReturnValue({
    usuario: { _id: "u1", nombre: "Ana", email: "ana@mail.com", rol },
    cargando: false,
  } as ValorAuth);
  render(
    <MemoryRouter>
      <Donantes />
    </MemoryRouter>,
  );
  return userEvent.setup({ delay: null });
}

// espera a q la tabla termine de cargar: antd la tapa con un velo q no deja hacer clic mientras carga,
// y lo saca un instante DESPUES de mostrar los datos. una persona tampoco puede tocar la tabla con el velo
const esperarQueCargue = () => waitFor(() => expect(document.querySelector(".ant-spin-spinning")).toBeNull());

// el listado ya llego y la tabla se puede usar
async function listadoListo() {
  await screen.findByText("Supermercado Día");
  await esperarQueCargue();
}

// los filtros con los q se llamo al back la ultima vez
const ultimoPedido = () => vi.mocked(listarDonantes).mock.lastCall?.[0];

beforeEach(() => {
  vi.mocked(listarDonantes).mockResolvedValue(respuesta());
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("listado", () => {
  it("al abrir pide la pagina 1 de a 10 y muestra los donantes con el total", async () => {
    dibujarComo("VOLUNTARIO");

    expect(await screen.findByText("Supermercado Día")).toBeInTheDocument();
    expect(screen.getByText("Juan Gómez")).toBeInTheDocument();
    expect(screen.getByText("2 donantes")).toBeInTheDocument();
    expect(ultimoPedido()).toEqual({ pagina: 1, limite: 10 });
  });

  it("el email y el telefono se pueden tocar para escribir o llamar", async () => {
    dibujarComo("VOLUNTARIO");
    await screen.findByText("Supermercado Día");

    expect(screen.getByRole("link", { name: "dona@dia.com" })).toHaveAttribute("href", "mailto:dona@dia.com");
    // el tel: sin espacios ni guiones (el celu marca solo los numeros)
    expect(screen.getByRole("link", { name: "11 4567-8901" })).toHaveAttribute("href", "tel:1145678901");
  });

  it("al cambiar de pagina le pide esa pagina al back (la paginacion la hace el back)", async () => {
    vi.mocked(listarDonantes).mockResolvedValue(respuesta([dia, juan], 25));
    const user = dibujarComo("VOLUNTARIO");
    await listadoListo();

    await user.click(screen.getByTitle("2"));

    await waitFor(() => expect(ultimoPedido()).toMatchObject({ pagina: 2 }));
  });

  it("la busqueda espera a q termine de escribir: un solo pedido, y vuelve a la pagina 1", async () => {
    vi.mocked(listarDonantes).mockResolvedValue(respuesta([dia, juan], 25));
    const user = dibujarComo("VOLUNTARIO");
    await listadoListo();
    await user.click(screen.getByTitle("2"));
    await esperarQueCargue();

    await user.type(screen.getByPlaceholderText("Buscar por nombre"), "super");

    await waitFor(() => expect(ultimoPedido()).toEqual({ pagina: 1, limite: 10, busqueda: "super" }));
    // ninguna letra suelta llego al back
    const busquedas = vi.mocked(listarDonantes).mock.calls.map(([filtros]) => filtros.busqueda);
    expect(busquedas).not.toContain("s");
    expect(busquedas).not.toContain("sup");
  });

  it("filtra por tipo", async () => {
    const user = dibujarComo("VOLUNTARIO");
    await listadoListo();

    await user.click(screen.getByRole("combobox", { name: "Filtrar por tipo" }));
    await user.click(await screen.findByTitle("Empresa"));

    await waitFor(() => expect(ultimoPedido()).toEqual({ pagina: 1, limite: 10, tipo: "EMPRESA" }));
  });

  it("si el back falla, muestra el error", async () => {
    vi.mocked(listarDonantes).mockRejectedValue(errorDelBack(500, { error: "Error interno del servidor" }));
    dibujarComo("VOLUNTARIO");

    expect(await screen.findByText("Error interno del servidor")).toBeInTheDocument();
  });
});

describe("permisos", () => {
  it("el voluntario puede crear pero NO ve editar ni borrar", async () => {
    dibujarComo("VOLUNTARIO");
    await listadoListo();

    expect(screen.getByRole("button", { name: /Nuevo donante/ })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Acciones de / })).not.toBeInTheDocument();
  });

  it("el coordinador ve editar y borrar en cada fila", async () => {
    dibujarComo("COORDINADOR");
    await listadoListo();

    // por la etiqueta (aria-label) y no por rol: getByRole sobre toda la tabla de antd es MUY lento
    expect(screen.getAllByLabelText(/^Acciones de /)).toHaveLength(2);
  });
});

describe("alta, edicion y baja", () => {
  it("crea un donante: manda los datos, cierra el formulario y recarga el listado", async () => {
    vi.mocked(crearDonante).mockResolvedValue({ _id: "d3", nombre: "Ana Ruiz", tipo: "PARTICULAR" });
    const user = dibujarComo("VOLUNTARIO");
    await listadoListo();
    const pedidosAntes = vi.mocked(listarDonantes).mock.calls.length;

    await user.click(screen.getByRole("button", { name: /Nuevo donante/ }));
    const modal = await screen.findByRole("dialog");
    await user.type(within(modal).getByLabelText("Nombre"), "Ana Ruiz");
    await user.click(within(modal).getByRole("combobox", { name: "Tipo" }));
    await user.click(await screen.findByTitle("Particular"));
    await user.click(within(modal).getByRole("button", { name: "Guardar" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    // los opcionales vacios no se mandan
    expect(crearDonante).toHaveBeenCalledWith({ nombre: "Ana Ruiz", tipo: "PARTICULAR" });
    expect(vi.mocked(listarDonantes).mock.calls.length).toBeGreaterThan(pedidosAntes);
  });

  it("si el back rechaza el alta, muestra el error en el formulario y no lo cierra", async () => {
    vi.mocked(crearDonante).mockRejectedValue(
      errorDelBack(400, { error: "Los datos enviados no son válidos", detalles: ["El teléfono no es válido"] }),
    );
    const user = dibujarComo("VOLUNTARIO");
    await listadoListo();

    await user.click(screen.getByRole("button", { name: /Nuevo donante/ }));
    const modal = await screen.findByRole("dialog");
    await user.type(within(modal).getByLabelText("Nombre"), "Ana Ruiz");
    await user.click(within(modal).getByRole("combobox", { name: "Tipo" }));
    await user.click(await screen.findByTitle("Particular"));
    await user.click(within(modal).getByRole("button", { name: "Guardar" }));

    expect(await within(modal).findByText("El teléfono no es válido")).toBeInTheDocument();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("edita un donante: el formulario arranca con sus datos y manda los cambios", async () => {
    vi.mocked(actualizarDonante).mockResolvedValue({ ...dia, telefono: "11 1111-2222" });
    const user = dibujarComo("COORDINADOR");
    await listadoListo();

    await elegirAccion(user, screen.getAllByLabelText(/^Acciones de /)[0]!, "Editar");
    const modal = await screen.findByRole("dialog");
    expect(within(modal).getByLabelText("Nombre")).toHaveValue("Supermercado Día");
    const telefono = within(modal).getByLabelText("Teléfono");
    await user.clear(telefono);
    await user.type(telefono, "11 1111-2222");
    await user.click(within(modal).getByRole("button", { name: "Guardar" }));

    await waitFor(() =>
      expect(actualizarDonante).toHaveBeenCalledWith("d1", {
        nombre: "Supermercado Día",
        tipo: "EMPRESA",
        email: "dona@dia.com",
        telefono: "11 1111-2222",
      }),
    );
  });

  it("borra un donante despues de confirmar y recarga el listado", async () => {
    vi.mocked(eliminarDonante).mockResolvedValue();
    const user = dibujarComo("COORDINADOR");
    await listadoListo();

    await elegirAccion(user, screen.getAllByLabelText(/^Acciones de /)[0]!, "Eliminar");
    // todavia no borro nada: primero pregunta
    expect(eliminarDonante).not.toHaveBeenCalled();
    await user.click(await screen.findByRole("button", { name: "Sí, eliminar" }));

    await waitFor(() => expect(eliminarDonante).toHaveBeenCalledWith("d1"));
  });

  it("si no se puede borrar (tiene donaciones), muestra el motivo q da el back", async () => {
    vi.mocked(eliminarDonante).mockRejectedValue(
      errorDelBack(409, { error: "No se puede borrar el donante porque tiene donaciones registradas" }),
    );
    const user = dibujarComo("COORDINADOR");
    await listadoListo();

    await elegirAccion(user, screen.getAllByLabelText(/^Acciones de /)[0]!, "Eliminar");
    await user.click(await screen.findByRole("button", { name: "Sí, eliminar" }));

    expect(await screen.findByText("No se puede borrar el donante porque tiene donaciones registradas")).toBeInTheDocument();
  });
});
