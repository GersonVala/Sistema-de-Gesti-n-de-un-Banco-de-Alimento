// tests de la pantalla de login: completo el form como una persona y miro q aparece
// userEvent.setup({ delay: null }) = escribe sin esperar entre tecla y tecla (si no, los tests tardan mucho)
// el back esta simulado: reemplazo solo iniciarSesion (mensajeDeError y el resto quedan de verdad)
import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import Login from "./Login";
import { AuthProvider } from "../context/AuthProvider";
import { iniciarSesion, type Usuario } from "../services/auth";
import { errorDeConexion, errorDelBack } from "../test/errores";

vi.mock("../services/auth", async (original) => ({
  ...(await original<typeof import("../services/auth")>()),
  iniciarSesion: vi.fn(),
}));

const ana: Usuario = { _id: "1", nombre: "Ana Pérez", email: "ana@mail.com", rol: "VOLUNTARIO" };

// state = lo q le pasa otra pantalla al navegar al login (ej el registro, o la sesion vencida)
function dibujar(state?: unknown) {
  render(
    <MemoryRouter initialEntries={[{ pathname: "/login", state }]}>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/donaciones" element={<p>pantalla de donaciones</p>} />
          <Route path="/donantes" element={<p>pantalla de donantes</p>} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  );
}

async function completarYEnviar(email: string, password: string) {
  const user = userEvent.setup({ delay: null });
  await user.type(screen.getByLabelText("Email"), email);
  await user.type(screen.getByLabelText("Contraseña"), password);
  await user.click(screen.getByRole("button", { name: "Ingresar" }));
}

afterEach(() => {
  vi.clearAllMocks();
});

describe("Login", () => {
  it("con datos correctos manda email y contraseña al back y entra a su inicio (voluntario: donaciones)", async () => {
    vi.mocked(iniciarSesion).mockResolvedValue(ana);
    dibujar();

    await completarYEnviar("ana@mail.com", "clave1234");

    expect(await screen.findByText("pantalla de donaciones")).toBeInTheDocument();
    expect(iniciarSesion).toHaveBeenCalledWith({ email: "ana@mail.com", password: "clave1234" });
  });

  it.each([
    ["el error q manda el back", errorDelBack(401, { error: "Credenciales inválidas" }), "Credenciales inválidas"],
    [
      "un aviso si el back no responde",
      errorDeConexion(),
      "No se pudo conectar con el servidor. Revisá tu conexión o probá de nuevo en un rato.",
    ],
  ])("si falla, muestra %s y se queda en el login", async (_caso, error, mensaje) => {
    vi.mocked(iniciarSesion).mockRejectedValue(error);
    dibujar();

    await completarYEnviar("ana@mail.com", "clavemal1");

    expect(await screen.findByText(mensaje)).toBeInTheDocument();
    expect(screen.queryByText("pantalla de donaciones")).not.toBeInTheDocument();
    // el boton vuelve a estar disponible para intentar de nuevo
    expect(screen.getByRole("button", { name: "Ingresar" })).toBeEnabled();
  });

  it("si lo mandaron al login desde otra pantalla, al ingresar vuelve a esa", async () => {
    vi.mocked(iniciarSesion).mockResolvedValue(ana);
    dibujar({ desde: "/donantes" });

    await completarYEnviar("ana@mail.com", "clave1234");

    expect(await screen.findByText("pantalla de donantes")).toBeInTheDocument();
  });

  it("con el form vacio no llama al back y marca los campos", async () => {
    dibujar();

    await userEvent.setup({ delay: null }).click(screen.getByRole("button", { name: "Ingresar" }));

    expect(await screen.findByText("Ingresá tu email")).toBeInTheDocument();
    expect(screen.getByText("Ingresá tu contraseña")).toBeInTheDocument();
    expect(iniciarSesion).not.toHaveBeenCalled();
  });

  it.each([
    [{ registrado: true }, "Tu cuenta se creó. Ingresá con tu email y contraseña."],
    [{ sesionVencida: true }, "Tu sesión venció. Ingresá de nuevo para seguir."],
  ])("si llega con %o muestra el aviso", (state, aviso) => {
    dibujar(state);

    expect(screen.getByText(aviso)).toBeInTheDocument();
  });
});
