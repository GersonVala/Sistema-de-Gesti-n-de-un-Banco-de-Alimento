// un indicador del panel: es un link a su pantalla, con el numero, q es y un dato de contexto
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { InboxOutlined } from "@ant-design/icons";
import TarjetaKpi from "./TarjetaKpi";

function dibujar(props: Partial<Parameters<typeof TarjetaKpi>[0]> = {}) {
  return render(
    <MemoryRouter>
      <TarjetaKpi etiqueta="Donaciones del mes" valor={8} destino="/donaciones" icono={<InboxOutlined />} {...props} />
    </MemoryRouter>,
  );
}

describe("TarjetaKpi", () => {
  it("es un link a su pantalla y se lee como 'numero + q es'", () => {
    dibujar({ contexto: "2 más que noviembre" });

    const link = screen.getByRole("link", { name: /Donaciones del mes/ });
    expect(link).toHaveAttribute("href", "/donaciones");
    expect(link).toHaveTextContent("8");
    expect(link).toHaveTextContent("2 más que noviembre");
  });

  it("en tono alerta se distingue del resto (ej los lotes por vencer)", () => {
    const { container } = dibujar({ tono: "alerta" });

    expect(container.querySelector(".kpi")).toHaveAttribute("data-tono", "alerta");
  });

  it("mientras carga muestra un esqueleto, no un 0", () => {
    dibujar({ valor: undefined });

    expect(screen.getByRole("link", { name: /Donaciones del mes/ })).not.toHaveTextContent("0");
  });
});
