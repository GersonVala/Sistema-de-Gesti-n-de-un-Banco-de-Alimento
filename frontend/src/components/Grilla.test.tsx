// la grilla de recuadros: lo mismo q una tabla con paginacion del back, pero en tarjetas
import { describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Grilla from "./Grilla";

const props = {
  etiqueta: "Organizaciones",
  clave: (x: { id: string }) => x.id,
  cargando: false,
  pagina: 1,
  limite: 2,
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

  it("la primera carga (sin items todavia) muestra recuadros esqueleto con la forma de las tarjetas, no un spinner", () => {
    const { container } = render(
      <Grilla {...props} cargando items={[]} total={0} onPagina={() => {}}>
        {(x) => <span>{x.id}</span>}
      </Grilla>,
    );

    expect(screen.getByRole("status", { name: "Cargando" })).toBeInTheDocument();
    expect(container.querySelectorAll(".ant-skeleton").length).toBeGreaterThan(1);
    expect(container.querySelector(".ant-spin-spinning")).toBeNull();
    expect(screen.queryByText("No hay nada")).toBeNull();
  });

  it("en forma de lista: renglones en vez de recuadros (el mismo paginado y el mismo vacio)", () => {
    render(
      <Grilla {...props} forma="lista" items={[{ id: "a" }]} total={1} onPagina={() => {}}>
        {(x) => <span>item {x.id}</span>}
      </Grilla>,
    );

    const lista = screen.getByRole("list", { name: "Organizaciones" });
    expect(lista).toHaveClass("lista-filas");
    expect(lista).not.toHaveClass("grilla");
  });
});

describe("Grilla agrupada", () => {
  const frutas = [
    { id: "1", nombre: "Manzana", tipo: "fruta" },
    { id: "2", nombre: "Lechuga", tipo: "verdura" },
    { id: "3", nombre: "Pera", tipo: "fruta" },
  ];

  it("arma una seccion por grupo, en el orden dado, con cuantos tiene, y saltea los vacios", () => {
    render(
      <Grilla
        etiqueta="Alimentos"
        items={frutas}
        clave={(f) => f.id}
        cargando={false}
        total={3}
        pagina={1}
        limite={10}
        onPagina={() => {}}
        vacio={null}
        grupos={[
          { clave: "verdura", titulo: "Verduras" },
          { clave: "carne", titulo: "Carnes" },
          { clave: "fruta", titulo: "Frutas" },
        ]}
        grupoDe={(f) => f.tipo}
      >
        {(f) => <span>{f.nombre}</span>}
      </Grilla>,
    );

    const titulos = screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent);
    expect(titulos).toEqual(["Verduras1", "Frutas2"]);
    expect(within(screen.getByRole("list", { name: "Frutas" })).getAllByRole("listitem")).toHaveLength(2);
    expect(screen.queryByRole("list", { name: "Carnes" })).toBeNull();
  });
});
