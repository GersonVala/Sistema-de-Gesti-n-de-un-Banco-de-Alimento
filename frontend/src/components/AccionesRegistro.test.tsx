// editar y eliminar (con confirmacion) un registro, adentro del menu "⋯": lo comparten donantes, organizaciones, productos y campañas
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import AccionesRegistro from "./AccionesRegistro";
import { elegirAccion } from "../test/acciones";

function renderizar() {
  const onEditar = vi.fn();
  const onBorrar = vi.fn();
  render(<AccionesRegistro nombre="Arroz" preguntaBorrar="¿Borrar Arroz?" onEditar={onEditar} onBorrar={onBorrar} />);
  return { onEditar, onBorrar, user: userEvent.setup() };
}

describe("AccionesRegistro", () => {
  it("es un solo boton '⋯' con el nombre del registro (no dos botones sueltos)", () => {
    renderizar();

    expect(screen.getByRole("button", { name: "Acciones de Arroz" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Editar|Eliminar/ })).not.toBeInTheDocument();
  });

  it("editar avisa enseguida", async () => {
    const { onEditar, user } = renderizar();

    await elegirAccion(user, screen.getByRole("button", { name: "Acciones de Arroz" }), "Editar");

    expect(onEditar).toHaveBeenCalled();
  });

  it("eliminar recien despues de confirmar", async () => {
    const { onBorrar, user } = renderizar();

    await elegirAccion(user, screen.getByRole("button", { name: "Acciones de Arroz" }), "Eliminar");
    expect(onBorrar).not.toHaveBeenCalled();
    expect(await screen.findByText("¿Borrar Arroz?")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Sí, eliminar" }));

    expect(onBorrar).toHaveBeenCalled();
  });
});
