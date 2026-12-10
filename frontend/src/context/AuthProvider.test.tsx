// tests del contexto de auth: dibujo un componente de prueba q usa useAuth y miro q muestra
// los servicios estan simulados (vi.mock): no hay back de verdad
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { AuthProvider } from "./AuthProvider";
import { useAuth } from "../hooks/useAuth";
import { EVENTO_SESION_VENCIDA } from "../services/api";
import { guardarToken, obtenerToken } from "../services/token";
import { iniciarSesion, obtenerUsuarioActual, type Usuario } from "../services/auth";

// reemplazo SOLO las funciones q llaman al back. el resto del modulo (ej cerrarSesion) queda como es
vi.mock("../services/auth", async (original) => ({
  ...(await original<typeof import("../services/auth")>()),
  iniciarSesion: vi.fn(),
  obtenerUsuarioActual: vi.fn(),
}));

const ana: Usuario = { _id: "1", nombre: "Ana Pérez", email: "ana@mail.com", rol: "VOLUNTARIO" };

// componente de prueba: muestra lo q tiene el contexto y en q ruta estoy
function Sonda() {
  const { usuario, cargando, ingresar, salir } = useAuth();
  const location = useLocation();
  return (
    <div>
      <p>ruta: {location.pathname}</p>
      <p>{cargando ? "cargando" : `usuario: ${usuario?.nombre ?? "ninguno"}`}</p>
      <button onClick={() => void ingresar({ email: "ana@mail.com", password: "clave1234" })}>ingresar</button>
      <button onClick={salir}>salir</button>
    </div>
  );
}

// MemoryRouter = un router q no usa la barra del navegador (ideal para tests), arranco en /panel
function dibujar() {
  return render(
    <MemoryRouter initialEntries={["/panel"]}>
      <AuthProvider>
        <Routes>
          <Route path="*" element={<Sonda />} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  );
}

afterEach(() => {
  vi.clearAllMocks();
});

describe("AuthProvider", () => {
  it("sin token guardado: no hay usuario y no le pregunta nada al back", () => {
    dibujar();

    expect(screen.getByText("usuario: ninguno")).toBeInTheDocument();
    expect(obtenerUsuarioActual).not.toHaveBeenCalled();
  });

  it("con token guardado (ej recargo la pagina): recupera el usuario con /auth/yo", async () => {
    guardarToken("abc123");
    vi.mocked(obtenerUsuarioActual).mockResolvedValue(ana);

    dibujar();

    // mientras pregunta muestra "cargando", y despues el usuario
    expect(screen.getByText("cargando")).toBeInTheDocument();
    expect(await screen.findByText("usuario: Ana Pérez")).toBeInTheDocument();
  });

  it("si el token guardado no sirve, queda sin usuario", async () => {
    guardarToken("token-viejo");
    vi.mocked(obtenerUsuarioActual).mockRejectedValue(new Error("401"));

    dibujar();

    expect(await screen.findByText("usuario: ninguno")).toBeInTheDocument();
  });

  it("ingresar guarda el usuario en el contexto", async () => {
    vi.mocked(iniciarSesion).mockResolvedValue(ana);
    dibujar();

    await userEvent.click(screen.getByRole("button", { name: "ingresar" }));

    expect(await screen.findByText("usuario: Ana Pérez")).toBeInTheDocument();
  });

  it("salir borra el token, saca el usuario y manda al login", async () => {
    guardarToken("abc123");
    vi.mocked(obtenerUsuarioActual).mockResolvedValue(ana);
    dibujar();
    await screen.findByText("usuario: Ana Pérez");

    await userEvent.click(screen.getByRole("button", { name: "salir" }));

    expect(obtenerToken()).toBeNull();
    expect(screen.getByText("usuario: ninguno")).toBeInTheDocument();
    expect(screen.getByText("ruta: /login")).toBeInTheDocument();
  });

  it("si api.ts avisa q la sesion vencio, saca el usuario y manda al login", async () => {
    guardarToken("abc123");
    vi.mocked(obtenerUsuarioActual).mockResolvedValue(ana);
    dibujar();
    await screen.findByText("usuario: Ana Pérez");

    // act = le aviso a react q esto cambia el estado (como lo haria el interceptor de axios)
    act(() => {
      window.dispatchEvent(new Event(EVENTO_SESION_VENCIDA));
    });

    expect(screen.getByText("usuario: ninguno")).toBeInTheDocument();
    expect(screen.getByText("ruta: /login")).toBeInTheDocument();
  });
});
