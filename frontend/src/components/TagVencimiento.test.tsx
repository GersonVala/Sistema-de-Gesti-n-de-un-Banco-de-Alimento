// la escala de urgencia de un vencimiento: rojo lo vencido o inmediato, naranja la semana, gris lo q tiene tiempo
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import TagVencimiento from "./TagVencimiento";

const UN_DIA = 24 * 60 * 60 * 1000;
// una fecha de calendario (00:00 UTC) a n dias de hoy en Argentina
function dia(n: number): string {
  const hoy = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Argentina/Buenos_Aires" }).format(new Date());
  return new Date(new Date(`${hoy}T00:00:00.000Z`).getTime() + n * UN_DIA).toISOString();
}
const tag = (texto: string) => screen.getByText(texto).closest(".ant-tag");

describe("TagVencimiento", () => {
  it("vencido: rojo solido, con icono (no depende solo del color)", () => {
    const { container } = render(<TagVencimiento fecha={dia(-2)} />);

    expect(tag("Vencido")).toHaveClass("ant-tag-solid");
    expect(container.querySelector(".anticon")).not.toBeNull();
  });

  it("hoy o mañana: rojo suave. hasta 7 dias: naranja", () => {
    render(
      <>
        <TagVencimiento fecha={dia(1)} />
        <TagVencimiento fecha={dia(6)} />
      </>,
    );

    expect(tag("Vence mañana")).toHaveClass("ant-tag-red");
    expect(tag("Vence mañana")).not.toHaveClass("ant-tag-solid");
    expect(tag("Vence en 6 días")).toHaveClass("ant-tag-orange");
  });

  it("con tiempo ya no es una alerta: gris, y pasado el mes ni siquiera es una etiqueta", () => {
    render(
      <>
        <TagVencimiento fecha={dia(20)} />
        <TagVencimiento fecha={dia(90)} />
      </>,
    );

    expect(tag("Vence en 20 días")).not.toHaveClass(/ant-tag-(red|orange|green)/);
    expect(screen.getByText("Vence en 90 días").closest(".ant-tag")).toBeNull();
  });
});
