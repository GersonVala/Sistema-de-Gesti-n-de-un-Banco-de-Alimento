// tests de las rutas protegidas: recorro la app como una persona, con y sin sesion, y con cada rol
// el back esta simulado: /auth/yo y /auth/login devuelven el usuario q le digo
import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, useLocation } from "react-router-dom";
import App from "./App";
import { AuthProvider } from "./context/AuthProvider";
import { iniciarSesion, obtenerUsuarioActual, type Usuario } from "./services/auth";
import { guardarToken } from "./services/token";

vi.mock("./services/auth", async (original) => ({
  ...(await original<typeof import("./services/auth")>()),
  iniciarSesion: vi.fn(),
  obtenerUsuarioActual: vi.fn(),
}));

const coordinadora: Usuario = { _id: "1", nombre: "Carla Gómez", email: "carla@mail.com", rol: "COORDINADOR" };
const voluntario: Usuario = { _id: "2", nombre: "Vicente Ruiz", email: "vicente@mail.com", rol: "VOLUNTARIO" };

// muestra en q ruta esta la app (en los tests no hay barra de direcciones para mirar)
function RutaActual() {
  return <p data-testid="ruta">{useLocation().pathname}</p>;
}

// usuario = quien tiene la sesion iniciada (como si recargara la pagina con su token guardado)
function abrir(ruta: string, usuario?: Usuario) {
  if (usuario) {
    guardarToken("abc123");
    vi.mocked(obtenerUsuarioActual).mockResolvedValue(usuario);
  }
  render(
    <MemoryRouter initialEntries={[ruta]}>
      <AuthProvider>
        <App />
        <RutaActual />
      </AuthProvider>
    </MemoryRouter>,
  );
}

const tituloLogin = () => screen.findByRole("heading", { name: "Banco de Alimentos" });

afterEach(() => {
  vi.clearAllMocks();
});

describe("sin sesion", () => {
  it.each(["/panel", "/donantes", "/", "/una-ruta-que-no-existe"])("%s manda al login", async (ruta) => {
    abrir(ruta);

    expect(await tituloLogin()).toBeInTheDocument();
  });

  it("despues de ingresar vuelve a la pantalla a la q queria ir", async () => {
    vi.mocked(iniciarSesion).mockResolvedValue(voluntario);
    abrir("/donantes");
    const user = userEvent.setup({ delay: null });

    await tituloLogin();
    await user.type(screen.getByLabelText("Email"), "vicente@mail.com");
    await user.type(screen.getByLabelText("Contraseña"), "clave1234");
    await user.click(screen.getByRole("button", { name: "Ingresar" }));

    expect(await screen.findByRole("heading", { level: 1, name: "Donantes" })).toBeInTheDocument();
  });

  it("registro y recuperar contraseña se pueden ver", async () => {
    abrir("/registro");

    expect(await screen.findByRole("heading", { name: "Crear cuenta" })).toBeInTheDocument();
  });
});

describe("mientras se verifica la sesion guardada", () => {
  it("muestra un cargando, no el login (asi al recargar no 'parpadea' el login)", () => {
    guardarToken("abc123");
    // una promesa q nunca termina = el back todavia no respondio
    vi.mocked(obtenerUsuarioActual).mockReturnValue(new Promise(() => {}));

    abrir("/donantes");

    expect(screen.getByLabelText("Verificando tu sesión")).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Banco de Alimentos" })).not.toBeInTheDocument();
    // y se queda en la ruta q pidio: no salta al login y vuelve (eso ensuciaria el historial del "atras")
    expect(screen.getByTestId("ruta")).toHaveTextContent("/donantes");
  });
});

describe("con sesion", () => {
  it.each([
    ["la coordinadora", coordinadora, "Hola, Carla"],
    ["el voluntario", voluntario, "Donaciones recibidas"],
  ])("/ lleva a %s a su pantalla de inicio", async (_quien, usuario, texto) => {
    abrir("/", usuario);

    // el titulo de la pantalla (el texto tambien aparece en la ruta "Donaciones / Donaciones recibidas")
    expect(await screen.findByRole("heading", { level: 1, name: texto })).toBeInTheDocument();
  });

  it("si ya tiene sesion, el login lo manda adentro", async () => {
    abrir("/login", coordinadora);

    expect(await screen.findByRole("heading", { level: 1, name: "Hola, Carla" })).toBeInTheDocument();
  });

  it("existe la pantalla de stock", async () => {
    abrir("/stock", voluntario);

    expect(await screen.findByRole("heading", { level: 1, name: "Stock" })).toBeInTheDocument();
  });

  it("existe la pantalla de productos", async () => {
    abrir("/productos", voluntario);

    expect(await screen.findByRole("heading", { level: 1, name: "Productos" })).toBeInTheDocument();
  });

  it("el voluntario NO puede ver la gestion de usuarios", async () => {
    abrir("/usuarios", voluntario);

    expect(await screen.findByText("No tenés permiso para ver esta pantalla.")).toBeInTheDocument();
  });

  it("el voluntario NO puede ver las solicitudes de contraseña", async () => {
    abrir("/solicitudes", voluntario);

    expect(await screen.findByText("No tenés permiso para ver esta pantalla.")).toBeInTheDocument();
  });

  it("el voluntario NO puede ver el panel: le muestra q no tiene permiso", async () => {
    abrir("/panel", voluntario);

    expect(await screen.findByText("No tenés permiso para ver esta pantalla.")).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: /^Hola, / })).not.toBeInTheDocument();
  });
});
