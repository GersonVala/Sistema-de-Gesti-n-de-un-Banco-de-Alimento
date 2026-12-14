// el icono de la categoria en su circulo pastel (decorativo: el nombre de la categoria se escribe al lado)
import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import CirculoCategoria from "./CirculoCategoria";
import { TONO_CATEGORIA } from "../utils/colores";

describe("CirculoCategoria", () => {
  it("dibuja el icono con el color de su categoria y el lector de pantalla lo saltea", () => {
    const { container } = render(<CirculoCategoria categoria="LACTEOS" />);

    const circulo = container.querySelector(".circulo-categoria") as HTMLElement;
    expect(circulo).toHaveAttribute("aria-hidden", "true");
    expect(circulo.querySelector("svg")).not.toBeNull();
    expect(circulo.style.color).not.toBe("");
    expect(circulo.dataset.categoria).toBe("LACTEOS");
    expect(TONO_CATEGORIA.LACTEOS.fondo).toBeTruthy();
  });
});
