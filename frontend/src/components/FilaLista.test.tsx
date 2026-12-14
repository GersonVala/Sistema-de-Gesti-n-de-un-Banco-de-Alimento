// un renglon de una lista compacta: marca, titulo, detalle, etiqueta y acciones en una sola fila
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import FilaLista from "./FilaLista";

describe("FilaLista", () => {
  it("muestra el titulo como encabezado, el detalle, la etiqueta y las acciones", () => {
    render(
      <FilaLista
        marca={<span>M</span>}
        titulo="Arroz"
        detalle="Kilos"
        etiqueta={<span>Almacén</span>}
        acciones={<button>Acciones de Arroz</button>}
      />,
    );

    expect(screen.getByRole("heading", { level: 2, name: "Arroz" })).toBeInTheDocument();
    expect(screen.getByText("Kilos")).toBeInTheDocument();
    expect(screen.getByText("Almacén")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Acciones de Arroz" })).toBeInTheDocument();
  });
});
