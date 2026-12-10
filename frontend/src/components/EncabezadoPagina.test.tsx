// el encabezado q comparten todas las pantallas: titulo, q hay en la pantalla, acciones e ilustracion
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { Button } from "antd";
import EncabezadoPagina from "./EncabezadoPagina";

describe("EncabezadoPagina", () => {
  it("muestra el titulo como encabezado principal, la descripcion y las acciones", () => {
    render(
      <EncabezadoPagina
        titulo="Donantes"
        descripcion="Personas, empresas e instituciones que donan alimentos al banco."
        ilustracion="donantes"
        acciones={<Button>Nuevo donante</Button>}
      />,
    );

    expect(screen.getByRole("heading", { level: 1, name: "Donantes" })).toBeInTheDocument();
    expect(screen.getByText("Personas, empresas e instituciones que donan alimentos al banco.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Nuevo donante" })).toBeInTheDocument();
  });

  it("la ilustracion es decorativa: el lector de pantalla la saltea", () => {
    const { container } = render(<EncabezadoPagina titulo="Stock" descripcion="x" ilustracion="stock" />);

    const dibujo = container.querySelector("svg.ilustracion");
    expect(dibujo).not.toBeNull();
    expect(dibujo).toHaveAttribute("aria-hidden", "true");
  });

  it("lo de abajo del titulo (ej los numeros del panel) va adentro del encabezado", () => {
    render(
      <EncabezadoPagina titulo="Panel" descripcion="Resumen" ilustracion="panel">
        <p>numeros</p>
      </EncabezadoPagina>,
    );

    expect(screen.getByText("numeros").closest(".encabezado-pagina")).not.toBeNull();
  });
});
