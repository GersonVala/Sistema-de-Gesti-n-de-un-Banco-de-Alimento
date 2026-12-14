// lo q se muestra cuando una tabla no tiene filas: un dibujo y q pasa
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { Button } from "antd";
import Vacio from "./Vacio";

describe("Vacio", () => {
  it("muestra el texto y una ayuda opcional, con el dibujo oculto para el lector de pantalla", () => {
    const { container } = render(<Vacio texto="No hay donantes" ayuda="Cargá el primero con Nuevo donante." />);

    expect(screen.getByText("No hay donantes")).toBeInTheDocument();
    expect(screen.getByText("Cargá el primero con Nuevo donante.")).toBeInTheDocument();
    expect(container.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });

  it("puede traer un boton con lo q conviene hacer", () => {
    render(<Vacio texto="No hay donantes" accion={<Button>Nuevo donante</Button>} />);

    expect(screen.getByRole("button", { name: "Nuevo donante" })).toBeInTheDocument();
  });
});
