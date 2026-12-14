// tests de la pantalla de usuarios (solo el coordinador): listar, dar de alta y editar el rol. el back esta simulado
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import Usuarios from "./Usuarios";
import { actualizarUsuario, crearUsuario, listarUsuarios } from "../services/usuarios";
import type { Usuario } from "../services/auth";
import type { ValorAuth } from "../context/AuthContext";
import { useAuth } from "../hooks/useAuth";
import { errorDelBack } from "../test/errores";

vi.mock("../services/usuarios", async (original) => ({
  ...(await original<typeof import("../services/usuarios")>()),
  listarUsuarios: vi.fn(),
  crearUsuario: vi.fn(),
  actualizarUsuario: vi.fn(),
}));
vi.mock("../hooks/useAuth", () => ({ useAuth: vi.fn() }));

// carla es quien tiene la sesion iniciada
const carla: Usuario = { _id: "u1", nombre: "Carla Gómez", email: "carla@mail.com", rol: "COORDINADOR" };
const ana: Usuario = { _id: "u2", nombre: "Ana Sosa", email: "ana@mail.com", rol: "VOLUNTARIO" };
const beto: Usuario = { _id: "u3", nombre: "Beto Díaz", email: "beto@mail.com", rol: "VOLUNTARIO" };

function dibujar() {
  vi.mocked(useAuth).mockReturnValue({ usuario: carla, cargando: false } as ValorAuth);
  render(
    <MemoryRouter>
      <Usuarios />
    </MemoryRouter>,
  );
  return userEvent.setup({ delay: null });
}

async function listadoListo() {
  await screen.findByText("Ana Sosa");
  await waitFor(() => expect(document.querySelector(".ant-spin-spinning")).toBeNull());
}

const fila = (texto: string) => screen.getByText(texto).closest("li")!;
const ultimoPedido = () => vi.mocked(listarUsuarios).mock.lastCall?.[0];

beforeEach(() => {
  vi.mocked(listarUsuarios).mockResolvedValue({ usuarios: [ana, beto, carla], total: 3, pagina: 1, limite: 10 });
  vi.mocked(crearUsuario).mockResolvedValue(ana);
  vi.mocked(actualizarUsuario).mockResolvedValue(ana);
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("Usuarios", () => {
  it("lista los usuarios con su email y su rol, cuantos hay, y marca quien sos vos", async () => {
    dibujar();
    await listadoListo();

    expect(screen.getByRole("heading", { level: 1, name: "Usuarios" })).toBeInTheDocument();
    expect(screen.getByText("3 usuarios")).toBeInTheDocument();
    expect(within(fila("Ana Sosa")).getByText("ana@mail.com")).toBeInTheDocument();
    expect(within(fila("Ana Sosa")).getByText("Voluntario")).toBeInTheDocument();
    expect(within(fila("Carla Gómez")).getByText("Coordinador")).toBeInTheDocument();
    expect(within(fila("Carla Gómez")).getByText("Vos")).toBeInTheDocument();
    expect(within(fila("Ana Sosa")).queryByText("Vos")).toBeNull();
  });

  it("filtrar por rol se lo pide al back", async () => {
    const user = dibujar();
    await listadoListo();

    // el input del radio de antd no recibe clics (pointer-events: none): se clickea su texto, como una persona
    await user.click(screen.getByText("Coordinadores"));

    await waitFor(() => expect(ultimoPedido()).toMatchObject({ rol: "COORDINADOR", pagina: 1 }));
  });

  it("da de alta un usuario con el rol elegido (ej otro coordinador) y recarga la lista", async () => {
    const user = dibujar();
    await listadoListo();

    await user.click(screen.getByRole("button", { name: /Nuevo usuario/ }));
    const modal = await screen.findByRole("dialog");
    await user.type(within(modal).getByLabelText("Nombre"), "  Marta Ríos ");
    await user.type(within(modal).getByLabelText("Email"), "marta@mail.com");
    await user.type(within(modal).getByLabelText("Contraseña"), "clave1234");
    await user.click(within(modal).getByText("Coordinador"));
    await user.click(within(modal).getByRole("button", { name: "Guardar" }));

    await waitFor(() =>
      expect(crearUsuario).toHaveBeenCalledWith({ nombre: "Marta Ríos", email: "marta@mail.com", password: "clave1234", rol: "COORDINADOR" }),
    );
    expect(await screen.findByText("Usuario creado. Pasale la contraseña a Marta Ríos en persona.")).toBeInTheDocument();
    expect(listarUsuarios).toHaveBeenCalledTimes(2);
  });

  it("el alta arranca como voluntario y pide una contraseña con letras y numeros", async () => {
    const user = dibujar();
    await listadoListo();

    await user.click(screen.getByRole("button", { name: /Nuevo usuario/ }));
    const modal = await screen.findByRole("dialog");
    expect(within(modal).getByRole("radio", { name: "Voluntario" })).toBeChecked();
    await user.type(within(modal).getByLabelText("Nombre"), "Marta Ríos");
    await user.type(within(modal).getByLabelText("Email"), "marta@mail.com");
    await user.type(within(modal).getByLabelText("Contraseña"), "solamenteletras");
    await user.click(within(modal).getByRole("button", { name: "Guardar" }));

    expect(await within(modal).findByText("Tiene que tener al menos una letra y un número")).toBeInTheDocument();
    expect(crearUsuario).not.toHaveBeenCalled();
  });

  it("editar: cambia el rol de otro usuario, sin campo de contraseña", async () => {
    const user = dibujar();
    await listadoListo();

    await user.click(screen.getByLabelText("Editar a Ana Sosa"));
    const modal = await screen.findByRole("dialog");
    expect(within(modal).queryByLabelText("Contraseña")).toBeNull();
    expect(within(modal).getByLabelText("Email")).toHaveValue("ana@mail.com");
    await user.click(within(modal).getByText("Coordinador"));
    await user.click(within(modal).getByRole("button", { name: "Guardar" }));

    await waitFor(() => expect(actualizarUsuario).toHaveBeenCalledWith("u2", { nombre: "Ana Sosa", email: "ana@mail.com", rol: "COORDINADOR" }));
    expect(await screen.findByText("Cambios guardados.")).toBeInTheDocument();
  });

  it("a vos mismo no te deja cambiarte el rol (y te dice por que)", async () => {
    const user = dibujar();
    await listadoListo();

    await user.click(screen.getByLabelText("Editar a Carla Gómez"));
    const modal = await screen.findByRole("dialog");

    expect(within(modal).getByRole("radio", { name: "Voluntario" })).toBeDisabled();
    expect(within(modal).getByText("No podés cambiar tu propio rol.")).toBeInTheDocument();
  });

  it("si el back rechaza (ej el ultimo coordinador), muestra su mensaje en el formulario", async () => {
    vi.mocked(actualizarUsuario).mockRejectedValue(errorDelBack(409, { error: "Tiene que quedar al menos un coordinador" }));
    const user = dibujar();
    await listadoListo();

    await user.click(screen.getByLabelText("Editar a Ana Sosa"));
    const modal = await screen.findByRole("dialog");
    await user.click(within(modal).getByRole("button", { name: "Guardar" }));

    expect(await within(modal).findByText("Tiene que quedar al menos un coordinador")).toBeInTheDocument();
  });
});
