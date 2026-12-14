// la grilla de recuadros: lo mismo q una tabla con paginacion del back, pero en tarjetas
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Grilla from "./Grilla";

const props = {
  etiqueta: "Organizaciones",
  clave: (x: { id: string }) => x.id,
  cargando: false,
  pagina: 1,
  limite: 2,
  textoTotal: (total: number) => `${total} organizaciones`,
  vacio: <p>No hay nada</p>,
};

describe("Grilla", () => {
  it("dibuja un elemento de lista por item, dentro de una lista con nombre", () => {
    render(
      <Grilla {...props} items={[{ id: "a" }, { id: "b" }]} total={2} onPagina={() => {}}>
        {(x) => <span>item {x.id}</span>}
      </Grilla>,
    );

    const lista = screen.getByRole("list", { name: "Organizaciones" });
    expect(lista.querySelectorAll(":scope > li")).toHaveLength(2);
    expect(screen.getByText("item a")).toBeInTheDocument();
    expect(screen.getByText("2 organizaciones")).toBeInTheDocument();
  });

  it("sin items (y sin cargar) muestra el vacio en vez de la lista", () => {
    render(
      <Grilla {...props} items={[]} total={0} onPagina={() => {}}>
        {(x) => <span>{x.id}</span>}
      </Grilla>,
    );

    expect(screen.getByText("No hay nada")).toBeInTheDocument();
    expect(screen.queryByRole("list")).toBeNull();
  });

  it("la paginacion es la del back: avisa la pagina elegida", async () => {
    const onPagina = vi.fn();
    render(
      <Grilla {...props} items={[{ id: "a" }, { id: "b" }]} total={5} onPagina={onPagina}>
        {(x) => <span>{x.id}</span>}
      </Grilla>,
    );

    await userEvent.click(screen.getByTitle("2"));
    expect(onPagina).toHaveBeenCalledWith(2);
  });
});
