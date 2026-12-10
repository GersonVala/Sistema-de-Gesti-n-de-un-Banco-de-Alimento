// cuanto lleva una campaña en curso: "Día 3 de 5" y una barra
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import ProgresoCampania from "./ProgresoCampania";

// un dia contado desde hoy (en Argentina), en el formato del back
function diaDesdeHoy(n: number) {
  const hoy = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Argentina/Buenos_Aires" }).format(new Date());
  return new Date(new Date(`${hoy}T00:00:00.000Z`).getTime() + n * 86_400_000).toISOString();
}

describe("ProgresoCampania", () => {
  it("cuenta el dia en q va, los dos extremos incluidos", () => {
    render(<ProgresoCampania fechaInicio={diaDesdeHoy(-2)} fechaFin={diaDesdeHoy(2)} />);

    expect(screen.getByText("Día 3 de 5")).toBeInTheDocument();
    // la barra es solo dibujo: el texto ya dice lo mismo
    expect(document.querySelector(".progreso-campania .ant-progress")).toHaveAttribute("aria-hidden", "true");
  });

  it("el primer dia es el dia 1 (no el 0)", () => {
    render(<ProgresoCampania fechaInicio={diaDesdeHoy(0)} fechaFin={diaDesdeHoy(3)} />);

    expect(screen.getByText("Día 1 de 4")).toBeInTheDocument();
  });

  it("una campaña de un solo dia no muestra '1 de 1': dice q es hoy", () => {
    render(<ProgresoCampania fechaInicio={diaDesdeHoy(0)} fechaFin={diaDesdeHoy(0)} />);

    expect(screen.getByText("Es hoy")).toBeInTheDocument();
  });
});
