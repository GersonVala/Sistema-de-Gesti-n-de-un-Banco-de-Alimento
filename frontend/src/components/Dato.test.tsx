// un dato de una tarjeta: si falta, una raya discreta (y el lector de pantalla oye q falta)
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { MailOutlined } from "@ant-design/icons";
import Dato from "./Dato";

describe("Dato", () => {
  it("muestra el dato con su icono", () => {
    render(
      <Dato icono={<MailOutlined />} faltante="Sin email">
        ana@mail.com
      </Dato>,
    );

    expect(screen.getByText("ana@mail.com")).toBeInTheDocument();
  });

  it("si falta: una raya a la vista y 'Sin email' para el lector de pantalla", () => {
    const { container } = render(
      <Dato icono={<MailOutlined />} faltante="Sin email">
        {undefined}
      </Dato>,
    );

    expect(screen.getByText("—")).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByText("Sin email")).toHaveClass("solo-lector");
    expect(container.querySelector(".dato")).toHaveClass("dato-faltante");
  });
});
