// las acciones de una entrega pendiente: "Marcar entregada" a la vista, "Cancelar" adentro del menu "⋯"
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import AccionesEntrega from "./AccionesEntrega";

function dibujar() {
  const onEntregada = vi.fn().mockResolvedValue(undefined);
  const onCancelar = vi.fn().mockResolvedValue(undefined);
  render(<AccionesEntrega nombre="Comedor Los Pibes" onEntregada={onEntregada} onCancelar={onCancelar} />);
  return { user: userEvent.setup({ delay: null }), onEntregada, onCancelar };
}

describe("AccionesEntrega", () => {
  it("marcar entregada esta a la vista y pide confirmacion", async () => {
    const { user, onEntregada } = dibujar();

    await user.click(screen.getByRole("button", { name: "Marcar entregada a Comedor Los Pibes" }));
    expect(onEntregada).not.toHaveBeenCalled();
    await user.click(await screen.findByText("Sí, marcar entregada"));

    expect(onEntregada).toHaveBeenCalled();
  });

  it("cancelar va en el menu (es la accion menos comun y la q no tiene vuelta) y tambien pide confirmacion", async () => {
    const { user, onCancelar } = dibujar();

    expect(screen.queryByText("Cancelar entrega")).toBeNull();
    await user.click(screen.getByRole("button", { name: "Más acciones de Comedor Los Pibes" }));
    await user.click(await screen.findByRole("menuitem", { name: "Cancelar entrega" }));
    expect(onCancelar).not.toHaveBeenCalled();
    await user.click(await screen.findByText("Sí, cancelar"));

    expect(onCancelar).toHaveBeenCalled();
  });
});
