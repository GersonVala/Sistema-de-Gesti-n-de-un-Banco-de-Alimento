// tests de la migracion con los datos de ejemplo (donantes, organizaciones y productos), contra la base en memoria
// termina en .mjs (no .js) para q migrate-mongo no lo confunda con una migracion
import { describe, expect, it } from "vitest";
import mongoose from "mongoose";
import request from "supertest";
import jwt from "jsonwebtoken";
import { DONANTES, ORGANIZACIONES, PRODUCTOS, down, up } from "./20261210014000-datos-ejemplo-catalogos.js";
import { app } from "../src/app.ts";
import { env } from "../src/config/env.ts";
import { Donante } from "../src/models/donante.model.ts";
import { Organizacion } from "../src/models/organizacion.model.ts";
import { Producto } from "../src/models/producto.model.ts";

const db = () => mongoose.connection.db;
const token = `Bearer ${jwt.sign({ id: new mongoose.Types.ObjectId().toString(), rol: "VOLUNTARIO" }, env.JWT_SECRET)}`;

describe("migracion datos-ejemplo-catalogos", () => {
  // la migracion usa el driver de mongo directo: NO pasa por las validaciones de mongoose
  // este test es la red: si alguien agrega un dato invalido (ej unidad "kilos"), falla aca y no en la oral
  it.each([
    ["donante", DONANTES, Donante],
    ["organizacion", ORGANIZACIONES, Organizacion],
    ["producto", PRODUCTOS, Producto],
  ])("cada %s de ejemplo cumple las validaciones del modelo", async (_nombre, datos, Modelo) => {
    for (const dato of datos) {
      await expect(new Modelo(dato).validate(), dato.nombre).resolves.toBeUndefined();
    }
  });

  it("carga todo y alcanza para ver la pagina 2 de donantes", async () => {
    await up(db());

    expect(await db().collection("donantes").countDocuments()).toBe(DONANTES.length);
    expect(await db().collection("organizaciones").countDocuments()).toBe(ORGANIZACIONES.length);
    expect(await db().collection("productos").countDocuments()).toBe(PRODUCTOS.length);
    expect(DONANTES.length).toBeGreaterThan(10);
  });

  it("lo cargado se puede leer por la api (ej la pagina 2 de donantes)", async () => {
    await up(db());

    const res = await request(app).get("/api/donantes?pagina=2").set("Authorization", token);

    expect(res.status).toBe(200);
    expect(res.body.donantes).toHaveLength(DONANTES.length - 10);
  });

  it("los productos cubren todas las categorias y unidades (asi los filtros tienen algo q mostrar)", () => {
    expect(new Set(PRODUCTOS.map((p) => p.categoria)).size).toBe(7);
    expect(new Set(PRODUCTOS.map((p) => p.unidadMedida)).size).toBe(3);
  });

  it("se puede correr dos veces sin duplicar nada", async () => {
    await up(db());
    await up(db());

    expect(await db().collection("donantes").countDocuments()).toBe(DONANTES.length);
    expect(await db().collection("productos").countDocuments()).toBe(PRODUCTOS.length);
  });

  it("si ya existe un producto con ese nombre (aunque sea en minusculas), lo saltea en vez de romper", async () => {
    // el indice unico de productos no distingue mayusculas: insertar "Arroz" romperia la migracion entera
    await Producto.init();
    await Producto.create({ nombre: "arroz", categoria: "ALMACEN", unidadMedida: "KG" });

    await up(db());

    expect(await db().collection("productos").countDocuments()).toBe(PRODUCTOS.length);
  });

  it("down borra SOLO lo q cargo la migracion: lo cargado a mano queda", async () => {
    // alguien cargo a mano un donante y un producto q se llaman igual q unos de ejemplo
    await Donante.create({ nombre: DONANTES[0].nombre, tipo: DONANTES[0].tipo });
    await Producto.create({ nombre: "Comida para mascotas", categoria: "OTROS", unidadMedida: "KG" });
    await up(db());

    await down(db());

    expect(await db().collection("donantes").countDocuments()).toBe(1);
    expect(await db().collection("organizaciones").countDocuments()).toBe(0);
    expect(await db().collection("productos").countDocuments()).toBe(1);
  });
});
