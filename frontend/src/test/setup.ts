// corre antes de cada archivo de tests (configurado en vite.config.ts, setupFiles)
import { afterEach } from "vitest";
import { cleanup } from "@testing-library/react";
// suma los matchers para el DOM: toBeInTheDocument, toHaveValue, toBeDisabled, etc
import "@testing-library/jest-dom/vitest";

// despues de cada test: saco de la pantalla lo q se dibujo y vacio el localStorage
// asi cada test arranca de cero (igual q la base en memoria del back)
afterEach(() => {
  cleanup();
  localStorage.clear();
});
