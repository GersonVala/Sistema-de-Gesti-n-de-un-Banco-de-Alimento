// tests de la pantalla de registro. el back esta simulado (solo registrarUsuario)
import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import Registro from "./Registro";
import { registrarUsuario, type Usuario } from "../services/auth";
import { errorDelBack } from "../test/errores";

vi.mock("../services/auth", async (original) => ({
  ...(await original<typeof import("../services/auth")>()),
  registrarUsuario: vi.fn(),
}));

const ana: Usuario = { _id: "1", nombre: "Ana Pérez", email: "ana@mail.com", rol: "VOLUNTARIO" };

// en vez del login de verdad, una pantalla q muestra el state con el q llego
function LoginDePrueba() {
  const location = useLocation();
  return <p>login con state: {JSON.stringify(location.state)}</p>;
}

function dibujar() {
  render(
    <MemoryRouter initialEntries={["/registro"]}>
      <Routes>
        <Route path="/registro" element={<Registro />} />
        <Route path="/login" element={<LoginDePrueba />} />
      </Routes>
    </MemoryRouter>,
  );
}

async function completarYEnviar() {
  const user = userEvent.setup({ delay: null });
  await user.type(screen.getByLabelText("Nombre y apellido"), "Ana Pérez");
  await user.type(screen.getByLabelText("Email"), "ana@mail.com");
  await user.type(screen.getByLabelText("Contraseña"), "clave1234");
  await user.type(screen.getByLabelText("Repetí la contraseña"), "clave1234");
  await user.click(screen.getByRole("button", { name: "Crear cuenta" }));
}

afterEach(() => {
  vi.clearAllMocks();
});

describe("Registro", () => {
  it("manda los datos SIN la contraseña repetida y vuelve al login avisando q se creo", async () => {
    vi.mocked(registrarUsuario).mockResolvedValue(ana);
    dibujar();

    await completarYEnviar();

    expect(await screen.findByText('login con state: {"registrado":true}')).toBeInTheDocument();
    expect(registrarUsuario).toHaveBeenCalledWith({ nombre: "Ana Pérez", email: "ana@mail.com", password: "clave1234" });
  });

  it("si el email ya existe, muestra el error del back y se queda", async () => {
    vi.mocked(registrarUsuario).mockRejectedValue(errorDelBack(409, { error: "Ya existe un registro con ese email" }));
    dibujar();

    await completarYEnviar();

    expect(await screen.findByText("Ya existe un registro con ese email")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Crear cuenta" })).toBeEnabled();
  });
});
