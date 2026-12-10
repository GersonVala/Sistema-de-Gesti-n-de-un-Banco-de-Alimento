// tests de la pantalla para pedir una contraseña nueva. el back esta simulado
import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import RecuperarContrasena from "./RecuperarContrasena";
import { solicitarRestablecimiento } from "../services/auth";
import { errorDeConexion } from "../test/errores";

vi.mock("../services/auth", async (original) => ({
  ...(await original<typeof import("../services/auth")>()),
  solicitarRestablecimiento: vi.fn(),
}));

async function dibujarYEnviar(email: string) {
  render(
    <MemoryRouter>
      <RecuperarContrasena />
    </MemoryRouter>,
  );
  const user = userEvent.setup({ delay: null });
  await user.type(screen.getByLabelText("Email"), email);
  await user.click(screen.getByRole("button", { name: "Enviar solicitud" }));
}

afterEach(() => {
  vi.clearAllMocks();
});

describe("RecuperarContrasena", () => {
  it("manda el email y muestra el mensaje q devuelve el back en lugar del form", async () => {
    vi.mocked(solicitarRestablecimiento).mockResolvedValue("Mensaje del back");

    await dibujarYEnviar("ana@mail.com");

    expect(await screen.findByText("Mensaje del back")).toBeInTheDocument();
    expect(solicitarRestablecimiento).toHaveBeenCalledWith("ana@mail.com");
    expect(screen.queryByRole("button", { name: "Enviar solicitud" })).not.toBeInTheDocument();
  });

  it("si no se pudo mandar, muestra el error y deja el form para reintentar", async () => {
    vi.mocked(solicitarRestablecimiento).mockRejectedValue(errorDeConexion());

    await dibujarYEnviar("ana@mail.com");

    expect(
      await screen.findByText("No se pudo conectar con el servidor. Revisá tu conexión o probá de nuevo en un rato."),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Enviar solicitud" })).toBeEnabled();
  });
});
