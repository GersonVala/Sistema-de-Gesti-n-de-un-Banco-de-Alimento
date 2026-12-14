// la barra de arriba de cada listado: filtros a la izquierda, cuantos resultados hay a la derecha
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { Input } from "antd";
import BarraHerramientas from "./BarraHerramientas";

const textoTotal = (total: number) => (total === 1 ? "1 donante" : `${total} donantes`);

describe("BarraHerramientas", () => {
  it("muestra los filtros y la cantidad de resultados", () => {
    render(
      <BarraHerramientas total={14} cargando={false} textoTotal={textoTotal}>
        <Input aria-label="Buscar" />
      </BarraHerramientas>,
    );

    expect(screen.getByLabelText("Buscar")).toBeInTheDocument();
    expect(screen.getByText("14 donantes")).toBeInTheDocument();
  });

  it("mientras carga por primera vez no muestra '0 donantes' (todavia no se sabe)", () => {
    render(<BarraHerramientas total={0} cargando textoTotal={textoTotal} />);

    expect(screen.queryByText("0 donantes")).not.toBeInTheDocument();
  });

  it("si no hay resultados lo dice", () => {
    render(<BarraHerramientas total={0} cargando={false} textoTotal={textoTotal} />);

    expect(screen.getByText("0 donantes")).toBeInTheDocument();
  });
});
