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

    const [lacteos, carnes] = container.querySelectorAll<HTMLElement>(".ant-tag");
    expect(lacteos!.style.background).not.toBe(carnes!.style.background);
  });

  it("las categorias NO usan los colores de los estados (rojo, naranja, verde): esos quedan para vencido o alerta", () => {
    const { container } = render(<TagCategoria categoria={CATEGORIA_PRODUCTO.CARNES} />);

    const tag = container.querySelector<HTMLElement>(".ant-tag")!;
    expect(tag.className).not.toMatch(/ant-tag-(red|orange|green|volcano|gold)/);
    expect(tag.style.background).not.toBe("");
  });

  it("cada categoria lleva su icono adelante del nombre", () => {
    const { container } = render(<TagCategoria categoria={CATEGORIA_PRODUCTO.LACTEOS} />);

    expect(container.querySelector(".ant-tag .anticon")).not.toBeNull();
  });
});
