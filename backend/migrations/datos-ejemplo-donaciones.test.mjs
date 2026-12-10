// tests de la migracion con donaciones de ejemplo, contra la base en memoria
// termina en .mjs (no .js) para q migrate-mongo no lo confunda con una migracion
import { describe, expect, it } from "vitest";
import mongoose from "mongoose";
import request from "supertest";
import jwt from "jsonwebtoken";
import { DONACIONES, down, up } from "./20261210050000-datos-ejemplo-donaciones.js";
import * as catalogos from "./20261210014000-datos-ejemplo-catalogos.js";
import { app } from "../src/app.ts";
import { env } from "../src/config/env.ts";
import { Donacion } from "../src/models/donacion.model.ts";
import { Lote } from "../src/models/lote.model.ts";
import { Producto } from "../src/models/producto.model.ts";

const db = () => mongoose.connection.db;
// el "client" es la conexion entera: con el se abre la transaccion
const client = () => mongoose.connection.getClient();
const token = `Bearer ${jwt.sign({ id: new mongoose.Types.ObjectId().toString(), rol: "VOLUNTARIO" }, env.JWT_SECRET)}`;
const totalLotes = DONACIONES.reduce((suma, d) => suma + d.lotes.length, 0);

describe("migracion datos-ejemplo-donaciones", () => {
  it("cada donante y producto nombrado existe en los datos de ejemplo de los catalogos", () => {
    const donantes = new Set(catalogos.DONANTES.map((d) => d.nombre));
    const productos = new Set(catalogos.PRODUCTOS.map((p) => p.nombre));

    for (const donacion of DONACIONES) {
      expect(donantes, donacion.donante).toContain(donacion.donante);
      for (const lote of donacion.lotes) expect(productos, lote.producto).toContain(lote.producto);
    }
  });

  // la migracion usa el driver de mongo directo: NO pasa por las validaciones de mongoose ni del service
  it("cada donacion y lote de ejemplo cumple las reglas de la app", async () => {
    const unidades = new Map(catalogos.PRODUCTOS.map((p) => [p.nombre, p.unidadMedida]));

    for (const donacion of DONACIONES) {
      // ingreso en el pasado (o hoy) y vencimiento desde el ingreso en adelante
      expect(donacion.diasAtras, donacion.donante).toBeGreaterThanOrEqual(0);
      for (const lote of donacion.lotes) {
        const id = `${donacion.donante} / ${lote.producto}`;
        expect(lote.venceEn, id).toBeGreaterThanOrEqual(-donacion.diasAtras);
        if (unidades.get(lote.producto) === "UNIDAD") expect(Number.isInteger(lote.cantidad), id).toBe(true);
        const documento = new Lote({
          donacion: new mongoose.Types.ObjectId(),
          producto: new mongoose.Types.ObjectId(),
          cantidad: lote.cantidad,
          cantidadDisponible: lote.cantidad,
          fechaVencimiento: new Date(),
        });
        await expect(documento.validate(), id).resolves.toBeUndefined();
      }
    }
  });

  it("si no estan los catalogos de ejemplo, corta con un mensaje claro y no carga nada", async () => {
    await expect(up(db(), client())).rejects.toThrow(
      "Faltan los datos de ejemplo de los catálogos: corré primero la migración datos-ejemplo-catalogos",
    );
    expect(await Donacion.countDocuments()).toBe(0);
  });

  it("carga las donaciones con sus lotes y el stock muestra lo q vence pronto y lo vencido", async () => {
    await catalogos.up(db());

    await up(db(), client());

    expect(await Donacion.countDocuments()).toBe(DONACIONES.length);
    expect(await Lote.countDocuments()).toBe(totalLotes);
    const porVencer = await request(app).get("/api/stock/por-vencer").set("Authorization", token);
    expect(porVencer.body.lotes.length).toBeGreaterThanOrEqual(3);
    expect(porVencer.body.lotes[0].diasRestantes).toBe(0);
    const stock = await request(app).get("/api/stock?limite=50").set("Authorization", token);
    expect(stock.body.stock.some((p) => p.vencido > 0)).toBe(true);
  });

  it("encuentra los productos aunque esten cargados con otras mayusculas o tildes", async () => {
    await catalogos.up(db());
    await Producto.updateOne({ nombre: "Azúcar" }, { nombre: "azucar" });

    await up(db(), client());

    expect(await Lote.countDocuments()).toBe(totalLotes);
  });

  it("se puede correr dos veces sin duplicar nada", async () => {
    await catalogos.up(db());

    await up(db(), client());
    await up(db(), client());

    expect(await Donacion.countDocuments()).toBe(DONACIONES.length);
    expect(await Lote.countDocuments()).toBe(totalLotes);
  });

  it("down borra SOLO lo q cargo la migracion: una donacion cargada por la app queda", async () => {
    await catalogos.up(db());
    const [donante] = await db().collection("donantes").find().limit(1).toArray();
    const [producto] = await db().collection("productos").find().limit(1).toArray();
    await request(app)
      .post("/api/donaciones")
      .set("Authorization", token)
      .send({ donante: donante._id, lotes: [{ producto: producto._id, cantidad: 3, fechaVencimiento: "2099-01-01" }] });
    await up(db(), client());

    await down(db(), client());

    expect(await Donacion.countDocuments()).toBe(1);
    expect(await Lote.countDocuments()).toBe(1);
  });
});
