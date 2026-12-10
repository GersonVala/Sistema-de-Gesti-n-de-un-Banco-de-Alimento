// los colores de las etiquetas: q TODOS se lean (contraste AA) y q cada color diga una sola cosa
import { describe, expect, it } from "vitest";
import { TONOS, TONO_CATEGORIA, TONO_ESTADO_CAMPANIA, TONO_ESTADO_ENTREGA, type Tono } from "./colores";

// contraste WCAG entre dos colores "#rrggbb" (la formula de la norma: luminancia relativa de cada uno)
function luminancia(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}
function contraste({ fondo, texto }: Tono): number {
  const [claro, oscuro] = [luminancia(fondo), luminancia(texto)].sort((a, b) => b - a);
  return (claro! + 0.05) / (oscuro! + 0.05);
}

describe("colores de las etiquetas", () => {
  it.each([...Object.entries(TONOS), ...Object.entries(TONO_CATEGORIA)])(
    "%s: el texto sobre su fondo pasa AA (4.5:1)",
    (_nombre, tono) => {
      expect(contraste(tono)).toBeGreaterThanOrEqual(4.5);
    },
  );

  it("ninguna categoria usa el rojo, el naranja o el verde: esos colores son de los estados", () => {
    const deEstado = [TONOS.rojo, TONOS.rojoFuerte, TONOS.naranja, TONOS.verde].map((t) => t.fondo);
    for (const tono of Object.values(TONO_CATEGORIA)) expect(deEstado).not.toContain(tono.fondo);
  });

  it("estados: pendiente amarillo, entregada verde, cancelada gris. en curso verde, proxima azul, finalizada gris", () => {
    expect(TONO_ESTADO_ENTREGA).toEqual({ PENDIENTE: "amarillo", ENTREGADA: "verde", CANCELADA: "gris" });
    expect(TONO_ESTADO_CAMPANIA).toEqual({ EN_CURSO: "verde", PROXIMA: "azul", FINALIZADA: "gris" });
  });
});
