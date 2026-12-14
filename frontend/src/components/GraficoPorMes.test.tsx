// el grafico de barras de donaciones y entregas por mes
import { describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import GraficoPorMes from "./GraficoPorMes";

const datos = [
  { mes: "2026-10", donaciones: 0, entregas: 0 },
  { mes: "2026-11", donaciones: 4, entregas: 2 },
  { mes: "2026-12", donaciones: 8, entregas: 1 },
];

describe("GraficoPorMes", () => {
  it("tiene la leyenda de las dos series y el mes corto debajo de cada grupo", () => {
    const { container } = render(<GraficoPorMes titulo="Donaciones y entregas por mes" datos={datos} />);

    const leyenda = container.querySelector(".grafico-leyenda") as HTMLElement;
    expect(within(leyenda).getByText("Donaciones")).toBeInTheDocument();
    expect(within(leyenda).getByText("Entregas")).toBeInTheDocument();
    expect(container.querySelectorAll(".grafico-eje-x span")).toHaveLength(3);
    expect(container.querySelector(".grafico-eje-x")).toHaveTextContent("OctNovDic");
  });

  it("dibuja una barra por cada valor mayor a 0, y la mas alta es la del valor mas grande", () => {
    const { container } = render(<GraficoPorMes titulo="Donaciones y entregas por mes" datos={datos} />);

    const barras = [...container.querySelectorAll<HTMLElement>(".grafico-barra")];
    // octubre no tiene nada: 4 barras (nov y dic, de cada serie)
    expect(barras).toHaveLength(4);
    const alto = (valor: string) => parseFloat(barras.find((b) => b.dataset.valor === valor)!.style.height);
    expect(Math.max(...barras.map((b) => parseFloat(b.style.height)))).toBe(alto("8"));
    // el eje llega justo hasta 8 (lineas cada 2): la barra del 8 toca el techo, asi se lee contra las lineas
    expect(alto("8")).toBe(100);
    // proporcional: el 4 mide la mitad que el 8
    expect(alto("4")).toBeCloseTo(alto("8") / 2);
  });

  it("el dibujo se saltea en el lector de pantalla: los numeros estan en una tabla con el mes entero", () => {
    const { container } = render(<GraficoPorMes titulo="Donaciones y entregas por mes" datos={datos} />);

    expect(container.querySelector(".grafico-area")).toHaveAttribute("aria-hidden", "true");
    const tabla = screen.getByRole("table", { name: "Donaciones y entregas por mes" });
    const fila = within(tabla).getByText("Diciembre 2026").closest("tr")!;
    expect(within(fila).getByText("8")).toBeInTheDocument();
    expect(within(fila).getByText("1")).toBeInTheDocument();
  });
});
