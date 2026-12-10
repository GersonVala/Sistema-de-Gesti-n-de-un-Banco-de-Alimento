// corre antes de cada archivo de tests (configurado en vite.config.ts, setupFiles)
import { afterEach, vi } from "vitest";
import { cleanup, configure } from "@testing-library/react";
// suma los matchers para el DOM: toBeInTheDocument, toHaveValue, toBeDisabled, etc
import "@testing-library/jest-dom/vitest";

// cuanto esperan findBy y waitFor a q aparezca algo. por defecto es 1 segundo, y con toda la suite corriendo
// en paralelo antd tarda mas en dibujar: no es q la pantalla falle, es q 1 segundo queda corto
configure({ asyncUtilTimeout: 5000 });

// despues de cada test: saco de la pantalla lo q se dibujo y vacio el localStorage
// asi cada test arranca de cero (igual q la base en memoria del back)
afterEach(() => {
  cleanup();
  localStorage.clear();
});

// jsdom no trae window.matchMedia y antd lo usa para saber el tamaño de pantalla (Grid.useBreakpoint)
// lo simulo diciendo q TODAS las medidas se cumplen = pantalla de compu
vi.stubGlobal("matchMedia", (query: string) => ({
  matches: true,
  media: query,
  onchange: null,
  addListener: () => {},
  removeListener: () => {},
  addEventListener: () => {},
  removeEventListener: () => {},
  dispatchEvent: () => false,
}));

// jsdom tampoco trae ResizeObserver (avisa cuando un elemento cambia de tamaño)
// antd lo usa en los menus desplegables. en los tests no hace falta q avise nada
vi.stubGlobal(
  "ResizeObserver",
  class {
    observe() {}
    unobserve() {}
    disconnect() {}
  },
);
