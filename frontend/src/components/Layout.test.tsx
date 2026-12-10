// tests de la barra superior: muestra quien esta logueado y cierra la sesion
// el back esta simulado: /auth/yo devuelve a Ana (como si recargara la pagina con su token guardado)
import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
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

function dibujar() {
  guardarToken("abc123");
  vi.mocked(obtenerUsuarioActual).mockResolvedValue(ana);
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
});
