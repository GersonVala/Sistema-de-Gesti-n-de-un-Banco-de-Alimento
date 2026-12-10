// el encabezado q comparten todas las pantallas: titulo, acciones e ilustracion
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { Button } from "antd";
import EncabezadoPagina from "./EncabezadoPagina";

describe("EncabezadoPagina", () => {
  it("muestra el titulo como encabezado principal y las acciones (sin texto abajo del titulo)", () => {
    render(
      <EncabezadoPagina
        titulo="Donantes"
        ilustracion="donantes"
        acciones={<Button>Nuevo donante</Button>}
      />,
    );

    expect(screen.getByRole("heading", { level: 1, name: "Donantes" })).toBeInTheDocument();
    expect(document.querySelector(".encabezado-pagina p")).toBeNull();
    expect(screen.getByRole("button", { name: "Nuevo donante" })).toBeInTheDocument();
  });

  it("la ilustracion es decorativa: el lector de pantalla la saltea", () => {
    const { container } = render(<EncabezadoPagina titulo="Stock" ilustracion="stock" />);

    const dibujo = container.querySelector("svg.ilustracion");
    expect(dibujo).not.toBeNull();
    expect(dibujo).toHaveAttribute("aria-hidden", "true");
  });

  it("lo de abajo del titulo (ej los numeros del panel) va adentro del encabezado", () => {
    render(
      <EncabezadoPagina titulo="Panel" ilustracion="panel">
        <p>numeros</p>
      </EncabezadoPagina>,
    );

    expect(screen.getByText("numeros").closest(".encabezado-pagina")).not.toBeNull();
  });
});
