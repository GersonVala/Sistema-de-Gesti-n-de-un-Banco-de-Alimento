// editar y borrar (con confirmacion) un registro: lo comparten donantes, organizaciones y productos
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import AccionesRegistro from "./AccionesRegistro";

describe("AccionesRegistro", () => {
  it("editar avisa enseguida; borrar recien despues de confirmar", async () => {
    const onEditar = vi.fn();
    const onBorrar = vi.fn();
    render(<AccionesRegistro nombre="Arroz" preguntaBorrar="¿Borrar Arroz?" onEditar={onEditar} onBorrar={onBorrar} />);

    await userEvent.click(screen.getByRole("button", { name: "Editar Arroz" }));
    expect(onEditar).toHaveBeenCalled();

    await userEvent.click(screen.getByRole("button", { name: "Borrar Arroz" }));
    expect(onBorrar).not.toHaveBeenCalled();
    expect(await screen.findByText("¿Borrar Arroz?")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Sí, borrar" }));
    expect(onBorrar).toHaveBeenCalled();
  });
});
