// tests de la pantalla de solicitudes de contraseña (solo el coordinador). el back esta simulado
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import Solicitudes from "./Solicitudes";
import { listarSolicitudes, resolverSolicitud, type Solicitud } from "../services/solicitudes";
import { errorDelBack } from "../test/errores";

vi.mock("../services/solicitudes", async (original) => ({
  ...(await original<typeof import("../services/solicitudes")>()),
  listarSolicitudes: vi.fn(),
  resolverSolicitud: vi.fn(),
}));

const pendiente: Solicitud = {
  _id: "s1",
  usuario: { _id: "u1", nombre: "Ana Sosa", email: "ana@mail.com" },
  estado: "PENDIENTE",
  createdAt: "2026-12-11T01:30:00.000Z",
};
const resuelta: Solicitud = {
  _id: "s2",
  usuario: { _id: "u2", nombre: "Beto Díaz", email: "beto@mail.com" },
  estado: "RESUELTA",
  createdAt: "2026-12-01T15:00:00.000Z",
};
// una solicitud de un usuario q despues se borro: no tiene q romper la pantalla
const huerfana: Solicitud = { _id: "s3", usuario: null, estado: "PENDIENTE", createdAt: "2026-12-02T15:00:00.000Z" };

type Usuario = ReturnType<typeof userEvent.setup>;

function dibujar() {
  render(
    <MemoryRouter>
      <Solicitudes />
    </MemoryRouter>,
  );
  return userEvent.setup({ delay: null });
}

async function listadoListo() {
  await screen.findByText("Ana Sosa");
  await waitFor(() => expect(document.querySelector(".ant-spin-spinning")).toBeNull());
}

const fila = (texto: string) => screen.getByText(texto).closest("article")!;
const ultimoPedido = () => vi.mocked(listarSolicitudes).mock.lastCall?.[0];

async function asignar(user: Usuario, password: string, confirmacion = password) {
  await user.click(screen.getByLabelText("Asignar contraseña a Ana Sosa"));
  const modal = await screen.findByRole("dialog");
  await user.type(within(modal).getByLabelText("Contraseña nueva"), password);
  await user.type(within(modal).getByLabelText("Repetí la contraseña"), confirmacion);
  await user.click(within(modal).getByText("Guardar"));
  return modal;
}

beforeEach(() => {
  vi.mocked(listarSolicitudes).mockResolvedValue({ solicitudes: [pendiente, resuelta, huerfana], total: 3, pagina: 1, limite: 10 });
  vi.mocked(resolverSolicitud).mockResolvedValue({ ...pendiente, estado: "RESUELTA" });
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("Solicitudes", () => {
  it("de entrada pide las pendientes, y muestra usuario, email, cuando lo pidio (hora de Argentina) y estado", async () => {
    dibujar();
    await listadoListo();

    expect(listarSolicitudes).toHaveBeenCalledWith({ pagina: 1, limite: 10, estado: "PENDIENTE" });
    expect(within(fila("Ana Sosa")).getByText("ana@mail.com")).toBeInTheDocument();
    expect(within(fila("Ana Sosa")).getByText("Pedida el 10/12/2026 22:30")).toBeInTheDocument();
    expect(within(fila("Ana Sosa")).getByText("Pendiente")).toBeInTheDocument();
    expect(within(fila("Beto Díaz")).getByText("Resuelta")).toBeInTheDocument();
    expect(screen.getByText("Usuario eliminado")).toBeInTheDocument();
  });

  it("se puede ver todas sacando el filtro", async () => {
    const user = dibujar();
    await listadoListo();

    await user.click(screen.getByLabelText("Filtrar por estado"));
    await user.click(await screen.findByTitle("Resueltas"));

    await waitFor(() => expect(ultimoPedido()).toEqual({ pagina: 1, limite: 10, estado: "RESUELTA" }));
  });

  it("solo las pendientes con usuario tienen el boton para asignar", async () => {
    dibujar();
    await listadoListo();

    expect(screen.getAllByLabelText(/^Asignar contraseña a /)).toHaveLength(1);
  });

  it("asignar manda la contraseña, avisa q hay q pasarsela a la persona y recarga", async () => {
    const user = dibujar();
    await listadoListo();
    const pedidosAntes = vi.mocked(listarSolicitudes).mock.calls.length;

    await asignar(user, "nueva12345");

    await waitFor(() => expect(resolverSolicitud).toHaveBeenCalledWith("s1", "nueva12345"));
    expect(await screen.findByText("Contraseña asignada. Pasásela a Ana Sosa en persona.")).toBeInTheDocument();
    await waitFor(() => expect(vi.mocked(listarSolicitudes).mock.calls.length).toBeGreaterThan(pedidosAntes));
  });

  it("la contraseña tiene q tener 8 caracteres y coincidir con la repetida", async () => {
    const user = dibujar();
    await listadoListo();

    const modal = await asignar(user, "corta", "otra");

    expect(await within(modal).findByText("Tiene que tener al menos 8 caracteres")).toBeInTheDocument();
    expect(await within(modal).findByText("Las contraseñas no coinciden")).toBeInTheDocument();
    expect(resolverSolicitud).not.toHaveBeenCalled();
  });

  it("si el back no deja (ej otro coordinador ya la resolvio), muestra su mensaje en el modal", async () => {
    vi.mocked(resolverSolicitud).mockRejectedValue(errorDelBack(409, { error: "La solicitud ya fue resuelta" }));
    const user = dibujar();
    await listadoListo();

    const modal = await asignar(user, "nueva12345");

    expect(await within(modal).findByText("La solicitud ya fue resuelta")).toBeInTheDocument();
  });
});
