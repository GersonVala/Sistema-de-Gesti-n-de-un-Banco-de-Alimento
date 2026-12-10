import { describe, expect, it } from "vitest";
import { destinoAlIngresar, rutaInicio } from "./rutas";

describe("rutaInicio", () => {
  it.each([
    ["COORDINADOR", "/panel"],
    ["VOLUNTARIO", "/donaciones"],
  ] as const)("%s arranca en %s", (rol, ruta) => {
    expect(rutaInicio(rol)).toBe(ruta);
  });
});

describe("destinoAlIngresar", () => {
  it("si venia de una pantalla (state.desde), vuelve a esa", () => {
    expect(destinoAlIngresar("VOLUNTARIO", { desde: "/donantes" })).toBe("/donantes");
  });

  it.each([null, undefined, {}, { registrado: true }, { desde: 123 }])("con state %o va al inicio de su rol", (state) => {
    expect(destinoAlIngresar("COORDINADOR", state)).toBe("/panel");
  });
});
