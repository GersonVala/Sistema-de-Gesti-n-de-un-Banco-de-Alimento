// las ilustraciones: planas a 3 colores (lila, amarillo, durazno), decorativas, y pueden "flotar"
import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import Ilustracion from "./Ilustracion";

describe("Ilustracion", () => {
  it("es decorativa y usa los colores de la marca (relleno lila, detalles amarillos y durazno)", () => {
    const { container } = render(<Ilustracion nombre="donantes" />);

    const svg = container.querySelector("svg")!;
    expect(svg).toHaveAttribute("aria-hidden", "true");
    for (const color of ["lila", "amarillo", "durazno"]) {
      expect(svg.querySelector(`[fill="var(--ilu-${color})"]`)).not.toBeNull();
    }
  });

  it("animada: aparece y flota (la animacion la apaga el CSS si la persona pidio menos movimiento)", () => {
    const { container } = render(<Ilustracion nombre="vacio" animada />);

    expect(container.querySelector("svg")).toHaveClass("ilustracion-animada");
  });
});
