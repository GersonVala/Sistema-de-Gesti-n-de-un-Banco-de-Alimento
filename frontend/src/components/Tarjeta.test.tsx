// el recuadro de las grillas: el menu "⋯" va arriba, al lado de la etiqueta; los botones grandes, abajo
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import Tarjeta from "./Tarjeta";

describe("Tarjeta", () => {
  it("el menu va en la cabecera y, si no hay botones, no hay pie", () => {
    const { container } = render(<Tarjeta titulo="Arroz" menu={<button>menu</button>} />);

    expect(screen.getByRole("button", { name: "menu" }).closest(".tarjeta-cabecera")).not.toBeNull();
    expect(container.querySelector(".tarjeta-acciones")).toBeNull();
  });

  it("los botones de acciones van abajo", () => {
    render(<Tarjeta titulo="Pedido de Ana" acciones={<button>Asignar contraseña</button>} />);

    expect(screen.getByRole("button", { name: "Asignar contraseña" }).closest(".tarjeta-acciones")).not.toBeNull();
  });
});
