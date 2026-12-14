// barras horizontales con su nombre y su valor (ej las organizaciones que mas recibieron)
import { describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import GraficoBarras from "./GraficoBarras";

const datos = [
  { clave: "a", nombre: "Comedor Los Pibes", valor: 6 },
  { clave: "b", nombre: "Hogar Santa Ana", valor: 3 },
  { clave: "c", nombre: "Club Villa Sur", valor: 0 },
];

describe("GraficoBarras", () => {
  it("una fila por dato, con su nombre y su valor escrito (no depende de la barra para leerse)", () => {
    render(<GraficoBarras etiqueta="Organizaciones" datos={datos} textoValor={(v) => `${v} entregas`} />);

    const lista = screen.getByRole("list", { name: "Organizaciones" });
    const fila = within(lista).getByText("Comedor Los Pibes").closest("li")!;
    expect(within(fila).getByText("6 entregas")).toBeInTheDocument();
    expect(within(lista).getAllByRole("listitem")).toHaveLength(3);
  });

  it("el largo de cada barra es proporcional al mayor (que llena todo el ancho)", () => {
    const { container } = render(<GraficoBarras etiqueta="Organizaciones" datos={datos} textoValor={String} />);

    const barras = [...container.querySelectorAll<HTMLElement>(".grafico-barras-relleno")];
    expect(barras.map((b) => b.style.width)).toEqual(["100%", "50%", "0%"]);
    // la barra es decorativa: el valor ya esta escrito
    expect(barras[0]!.closest(".grafico-barras-pista")).toHaveAttribute("aria-hidden", "true");
  });

  it("si todos valen 0 no se rompe (no divide por 0)", () => {
    const { container } = render(
      <GraficoBarras etiqueta="x" datos={[{ clave: "a", nombre: "A", valor: 0 }]} textoValor={String} />,
    );

    expect(container.querySelector<HTMLElement>(".grafico-barras-relleno")!.style.width).toBe("0%");
  });
});

describe("GraficoBarras con todos los valores iguales", () => {
  it("no dibuja barras (todas al 100% no dicen nada): queda la lista con el valor", () => {
    const iguales = [
      { clave: "a", nombre: "Comedor Los Pibes", valor: 2 },
      { clave: "b", nombre: "Hogar Santa Ana", valor: 2 },
    ];
    const { container } = render(<GraficoBarras etiqueta="Organizaciones" datos={iguales} textoValor={(v) => `${v} entregas`} />);

    expect(container.querySelector(".grafico-barras-pista")).toBeNull();
    expect(within(screen.getByText("Hogar Santa Ana").closest("li")!).getByText("2 entregas")).toBeInTheDocument();
  });
});
