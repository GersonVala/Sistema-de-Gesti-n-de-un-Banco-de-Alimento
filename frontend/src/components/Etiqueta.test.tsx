// la etiqueta de color de toda la app: semibold, con un punto (o un icono) adelante y el tono pedido
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { CheckOutlined } from "@ant-design/icons";
import Etiqueta from "./Etiqueta";

describe("Etiqueta", () => {
  it("sin icono lleva un punto adelante, y dice su tono", () => {
    render(<Etiqueta tono="verde">Entregada</Etiqueta>);

    const etiqueta = screen.getByText("Entregada").closest(".ant-tag")!;
    expect(etiqueta).toHaveAttribute("data-tono", "verde");
    expect(etiqueta.querySelector(".etiqueta-punto")).not.toBeNull();
  });

  it("con icono, el icono reemplaza al punto", () => {
    render(
      <Etiqueta tono="azul" icono={<CheckOutlined />}>
        Lista
      </Etiqueta>,
    );

    const etiqueta = screen.getByText("Lista").closest(".ant-tag")!;
    expect(etiqueta.querySelector(".anticon-check")).not.toBeNull();
    expect(etiqueta.querySelector(".etiqueta-punto")).toBeNull();
  });
});
