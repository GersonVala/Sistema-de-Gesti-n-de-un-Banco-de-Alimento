// tests de la barra superior: muestra quien esta logueado y cierra la sesion
// el back esta simulado: /auth/yo devuelve a Ana (como si recargara la pagina con su token guardado)
import { afterEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import Layout from "./Layout";
import { AuthProvider } from "../context/AuthProvider";
import { obtenerUsuarioActual, type Usuario } from "../services/auth";
import { guardarToken, obtenerToken } from "../services/token";

vi.mock("../services/auth", async (original) => ({
  ...(await original<typeof import("../services/auth")>()),
  obtenerUsuarioActual: vi.fn(),
}));

const ana: Usuario = { _id: "1", nombre: "Ana Pérez", email: "ana@mail.com", rol: "COORDINADOR" };

function dibujar(usuario: Usuario = ana) {
  guardarToken("abc123");
  vi.mocked(obtenerUsuarioActual).mockResolvedValue(usuario);
  render(
    <MemoryRouter initialEntries={["/panel"]}>
      <AuthProvider>
        <Routes>
          <Route element={<Layout />}>
            <Route path="/panel" element={<p>pantalla del panel</p>} />
          </Route>
          <Route path="/login" element={<p>pantalla de login</p>} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  );
}

afterEach(() => {
  vi.clearAllMocks();
});

describe("Layout", () => {
  it("muestra el nombre de quien esta logueado y, al abrir su menu, el rol", async () => {
    dibujar();
    const user = userEvent.setup({ delay: null });

    await user.click(await screen.findByRole("button", { name: /Ana Pérez/ }));

    expect(await screen.findByText("Rol: Coordinador")).toBeInTheDocument();
  });

  it("Cerrar sesión borra el token y manda al login", async () => {
    dibujar();
    const user = userEvent.setup({ delay: null });

    await user.click(await screen.findByRole("button", { name: /Ana Pérez/ }));
    await user.click(await screen.findByText("Cerrar sesión"));

    expect(await screen.findByText("pantalla de login")).toBeInTheDocument();
    expect(obtenerToken()).toBeNull();
  });

  it.each([
    ["COORDINADOR", true],
    ["VOLUNTARIO", false],
  ] as const)("con rol %s, Panel (en la barra) y Contraseñas (en el menu de la cuenta) se ven: %s", async (rol, seVe) => {
    dibujar({ ...ana, rol });
    const user = userEvent.setup({ delay: null });

    // espero a q llegue el usuario (aparece su nombre) y despues miro la barra
    const cuenta = await screen.findByRole("button", { name: /Ana Pérez/ });

    const navegacion = screen.getByRole("navigation", { name: "Principal" });
    expect(within(navegacion).queryByRole("link", { name: "Panel" }) !== null).toBe(seVe);
    // Contraseñas ya no esta en la barra: es una tarea de la cuenta del coordinador
    expect(within(navegacion).queryByRole("link", { name: "Contraseñas" })).toBeNull();
    await user.click(cuenta);
    await screen.findByText(/^Rol: /);
    expect(screen.queryByRole("link", { name: "Contraseñas" }) !== null).toBe(seVe);
    // la gestion de usuarios va en el mismo menu, tambien solo para el coordinador
    expect(screen.queryByRole("link", { name: "Usuarios" }) !== null).toBe(seVe);
  });

  it("la barra tiene sombra solo cuando se bajo la pagina (separa la barra del contenido q pasa por abajo)", async () => {
    dibujar();
    await screen.findByRole("button", { name: /Ana Pérez/ });
    const barra = document.querySelector(".barra-superior")!;
    expect(barra).not.toHaveClass("con-sombra");

    window.scrollY = 120;
    fireEvent.scroll(window);
    expect(barra).toHaveClass("con-sombra");

    window.scrollY = 0;
    fireEvent.scroll(window);
    expect(barra).not.toHaveClass("con-sombra");
  });

  it("el grupo Donaciones tiene la opcion Productos", async () => {
    dibujar({ ...ana, rol: "VOLUNTARIO" });
    const user = userEvent.setup({ delay: null });
    await screen.findByRole("button", { name: /Ana Pérez/ });

    await user.click(screen.getByRole("button", { name: /^Donaciones/ }));

    expect(await screen.findByRole("link", { name: "Productos" })).toHaveAttribute("href", "/productos");
    expect(screen.getByRole("link", { name: "Stock" })).toHaveAttribute("href", "/stock");
  });
});
