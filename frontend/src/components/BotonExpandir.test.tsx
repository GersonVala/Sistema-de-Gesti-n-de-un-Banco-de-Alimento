// el boton para desplegar una fila de tabla: una flecha q gira, con un nombre q dice q abre
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import BotonExpandir from "./BotonExpandir";

describe("BotonExpandir", () => {
  it("cerrado: dice q muestra el detalle; al tocarlo avisa", async () => {
    const alTocar = vi.fn();
    render(<BotonExpandir abierto={false} texto="los lotes de Almacén Don Pedro" onClick={alTocar} />);

    const boton = screen.getByRole("button", { name: "Ver los lotes de Almacén Don Pedro" });
    expect(boton).toHaveAttribute("aria-expanded", "false");
    await userEvent.click(boton);
    expect(alTocar).toHaveBeenCalled();
  });

  it("abierto: dice q lo oculta y la flecha gira", () => {
    const { container } = render(<BotonExpandir abierto texto="los lotes de Almacén Don Pedro" onClick={() => {}} />);

    expect(screen.getByRole("button", { name: "Ocultar los lotes de Almacén Don Pedro" })).toHaveAttribute("aria-expanded", "true");
    expect(container.querySelector(".chevron")).toHaveClass("chevron-abierto");
  });
});
