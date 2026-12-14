// el encabezado de las pantallas: "compacto" (barra clara, una fila) en todas, "hero" (banda violeta con dibujo) solo en el panel
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { Button } from "antd";
import EncabezadoPagina from "./EncabezadoPagina";

describe("EncabezadoPagina", () => {
  it("compacto (el de siempre): titulo, acciones y de q seccion es, sin dibujo ni texto abajo del titulo", () => {
    const { container } = render(
      <EncabezadoPagina
        titulo="Donantes"
        seccion="Donaciones"
        ilustracion="donantes"
        acciones={<Button>Nuevo donante</Button>}
      />,
    );

    expect(screen.getByRole("heading", { level: 1, name: "Donantes" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Nuevo donante" })).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: "Estás en" })).toHaveTextContent("Donaciones");
    expect(container.querySelector(".encabezado-compacto")).not.toBeNull();
    expect(container.querySelector("svg.ilustracion")).toBeNull();
    expect(container.querySelector(".encabezado-pagina p")).toBeNull();
  });

  it("pone el titulo de la pestaña del navegador, y al salir de la pantalla deja el de antes", () => {
    document.title = "Banco de Alimentos · Fundación SI";
    const { unmount } = render(<EncabezadoPagina titulo="Entregas" ilustracion="entregas" />);

    expect(document.title).toBe("Entregas · Fundación SI");
    unmount();
    expect(document.title).toBe("Banco de Alimentos · Fundación SI");
  });

  it("la pestaña puede llevar otro nombre q el titulo (el panel saluda, pero la pestaña dice Panel)", () => {
    render(<EncabezadoPagina variante="hero" titulo="Hola, Ana" pestana="Panel" ilustracion="panel" />);

    expect(document.title).toBe("Panel · Fundación SI");
  });

  it("sin seccion (ej Campañas, q esta sola en el menu) no hay ruta de navegacion", () => {
    render(<EncabezadoPagina titulo="Campañas" ilustracion="campanias" />);

    expect(screen.queryByRole("navigation", { name: "Estás en" })).toBeNull();
  });

  it("hero: la banda con el dibujo (decorativo, el lector lo saltea) y el subtitulo", () => {
    const { container } = render(
      <EncabezadoPagina variante="hero" titulo="Hola, Ana" subtitulo="miércoles 10 de diciembre" ilustracion="panel" />,
    );

    expect(container.querySelector(".encabezado-hero")).not.toBeNull();
    expect(screen.getByText("miércoles 10 de diciembre")).toBeInTheDocument();
    const dibujo = container.querySelector("svg.ilustracion");
    expect(dibujo).toHaveAttribute("aria-hidden", "true");
  });

  it("lo de abajo del titulo (ej los numeros del panel) va adentro del encabezado", () => {
    render(
      <EncabezadoPagina variante="hero" titulo="Panel" ilustracion="panel">
        <p>numeros</p>
      </EncabezadoPagina>,
    );

    expect(screen.getByText("numeros").closest(".encabezado-pagina")).not.toBeNull();
  });
});
