// cada categoria de producto con su color, para ubicarla de un vistazo en las tablas
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import TagCategoria from "./TagCategoria";
import { CATEGORIA_PRODUCTO } from "../services/productos";

describe("TagCategoria", () => {
  it("muestra el nombre de la categoria (el color solo acompaña, no reemplaza al texto)", () => {
    render(<TagCategoria categoria={CATEGORIA_PRODUCTO.FRUTAS_Y_VERDURAS} />);

    expect(screen.getByText("Frutas y verduras")).toBeInTheDocument();
  });

  it("categorias distintas van con colores distintos", () => {
    const { container } = render(
      <>
        <TagCategoria categoria={CATEGORIA_PRODUCTO.LACTEOS} />
        <TagCategoria categoria={CATEGORIA_PRODUCTO.CARNES} />
      </>,
    );

    const [lacteos, carnes] = container.querySelectorAll(".ant-tag");
    expect(lacteos.className).not.toBe(carnes.className);
  });
});
