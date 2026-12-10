// lo q se ve mientras se verifica la sesion guardada: el esqueleto de la app, no una pantalla en blanco con un spinner
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import Cargando from "./Cargando";

describe("Cargando", () => {
  it("dibuja la forma de la app (barra y hoja) con esqueletos, y avisa q esta verificando la sesion", () => {
    const { container } = render(<Cargando />);

    expect(screen.getByRole("status", { name: "Verificando tu sesión" })).toBeInTheDocument();
    expect(container.querySelector(".ant-skeleton")).not.toBeNull();
    expect(container.querySelector(".ant-spin")).toBeNull();
  });
});
