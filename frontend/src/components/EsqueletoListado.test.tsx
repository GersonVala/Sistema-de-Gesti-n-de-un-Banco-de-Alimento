// el esqueleto de un listado mientras llega la primera pagina: con la forma de lo q va a aparecer
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import EsqueletoListado from "./EsqueletoListado";

describe("EsqueletoListado", () => {
  it("en forma de tarjetas: una lista de recuadros", () => {
    const { container } = render(<EsqueletoListado forma="tarjetas" />);

    expect(screen.getByRole("status", { name: "Cargando" })).toBeInTheDocument();
    expect(container.querySelectorAll(".grilla > li").length).toBeGreaterThan(1);
  });

  it("en forma de tabla: renglones", () => {
    const { container } = render(<EsqueletoListado forma="tabla" />);

    expect(screen.getByRole("status", { name: "Cargando" })).toBeInTheDocument();
    expect(container.querySelector(".ant-skeleton")).not.toBeNull();
    expect(container.querySelector(".grilla")).toBeNull();
  });
});
