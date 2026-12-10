// una fecha corta en una tabla ("8 dic"), con la fecha completa para quien la necesite
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import FechaCorta from "./FechaCorta";

describe("FechaCorta", () => {
  it("es un <time> con la fecha de maquina y la completa al pasar el mouse", () => {
    render(<FechaCorta fecha="2026-11-28T00:00:00.000Z" />);

    const fecha = document.querySelector("time")!;
    expect(fecha).toHaveAttribute("datetime", "2026-11-28");
    expect(fecha).toHaveAttribute("title", "28/11/2026");
    expect(screen.getByText(/^28 nov/)).toBe(fecha);
  });
});
