// tests de la migracion con entregas de ejemplo, contra la base en memoria
// termina en .mjs (no .js) para q migrate-mongo no lo confunda con una migracion
import { beforeEach, describe, expect, it } from "vitest";
import mongoose from "mongoose";
import request from "supertest";
import jwt from "jsonwebtoken";
import { ENTREGAS, down, up } from "./20261210060000-datos-ejemplo-entregas.js";
import * as catalogos from "./20261210014000-datos-ejemplo-catalogos.js";
import * as donaciones from "./20261210050000-datos-ejemplo-donaciones.js";
import { app } from "../src/app.ts";
import { env } from "../src/config/env.ts";
import { Donacion } from "../src/models/donacion.model.ts";
import { Entrega } from "../src/models/entrega.model.ts";
import { Lote } from "../src/models/lote.model.ts";

const db = () => mongoose.connection.db;
const client = () => mongoose.connection.getClient();
const token = (rol) => `Bearer ${jwt.sign({ id: new mongoose.Types.ObjectId().toString(), rol }, env.JWT_SECRET)}`;
const COORDINADOR = token("COORDINADOR");

// cuanto hay disponible en cada lote: { idLote: cantidad }
async function disponiblePorLote() {
  const lotes = await Lote.find({}, { cantidadDisponible: 1 }).lean();
  return Object.fromEntries(lotes.map((l) => [String(l._id), l.cantidadDisponible]));
}

describe("migracion datos-ejemplo-entregas", () => {
  describe("los datos de ejemplo", () => {
    it("cada organizacion y producto nombrado existe en los catalogos de ejemplo", () => {
      const organizaciones = new Set(catalogos.ORGANIZACIONES.map((o) => o.nombre));
      const productos = new Set(catalogos.PRODUCTOS.map((p) => p.nombre));

      for (const entrega of ENTREGAS) {
        expect(organizaciones, entrega.organizacion).toContain(entrega.organizacion);
        for (const item of entrega.items) expect(productos, item.producto).toContain(item.producto);
      }
    });

    it("cumplen las reglas de la app: estado valido, cantidad > 0, enteros si es por unidad", async () => {
      const unidades = new Map(catalogos.PRODUCTOS.map((p) => [p.nombre, p.unidadMedida]));

      for (const entrega of ENTREGAS) {
        // las pendientes son de hoy en adelante, las entregadas y canceladas ya pasaron (o son de hoy)
        if (entrega.estado === "PENDIENTE") expect(entrega.dia, entrega.organizacion).toBeGreaterThanOrEqual(0);
        else expect(entrega.dia, entrega.organizacion).toBeLessThanOrEqual(0);
        for (const item of entrega.items) {
          const id = `${entrega.organizacion} / ${item.producto}`;
          if (unidades.get(item.producto) === "UNIDAD") expect(Number.isInteger(item.cantidad), id).toBe(true);
        }
        const documento = new Entrega({
          organizacion: new mongoose.Types.ObjectId(),
          estado: entrega.estado,
          items: entrega.items.map((i) => ({ lote: new mongoose.Types.ObjectId(), cantidad: i.cantidad })),
        });
        await expect(documento.validate(), entrega.organizacion).resolves.toBeUndefined();
      }
    });

    it("hay de todos los estados", () => {
      expect(new Set(ENTREGAS.map((e) => e.estado))).toEqual(new Set(["PENDIENTE", "ENTREGADA", "CANCELADA"]));
    });
  });

  it("si no estan las donaciones de ejemplo, corta con un mensaje claro y no carga nada", async () => {
    await catalogos.up(db());

    await expect(up(db(), client())).rejects.toThrow(
      "Faltan las donaciones de ejemplo: corré primero la migración datos-ejemplo-donaciones",
    );
    expect(await Entrega.countDocuments()).toBe(0);
  });

  describe("con los catalogos y las donaciones de ejemplo cargados", () => {
    beforeEach(async () => {
      await catalogos.up(db());
      await donaciones.up(db(), client());
    });

    it("carga las entregas y la api las lista", async () => {
      await up(db(), client());

      const res = await request(app).get("/api/entregas?limite=50").set("Authorization", COORDINADOR);
      expect(res.body.total).toBe(ENTREGAS.length);
      const detalle = await request(app).get(`/api/entregas/${res.body.entregas[0]._id}`).set("Authorization", COORDINADOR);
      expect(detalle.status).toBe(200);
      expect(detalle.body.entrega.items[0].lote.producto.nombre).toBeDefined();
    });

    it("descuenta el stock de las entregadas y pendientes, NO el de las canceladas", async () => {
      const antes = await disponiblePorLote();

      await up(db(), client());

      const despues = await disponiblePorLote();
      const descontado = {};
      for (const entrega of await Entrega.find().lean()) {
        if (entrega.estado === "CANCELADA") continue;
        for (const item of entrega.items) descontado[item.lote] = (descontado[item.lote] ?? 0) + item.cantidad;
      }
      for (const [lote, cantidad] of Object.entries(antes)) {
        expect(despues[lote], lote).toBeCloseTo(cantidad - (descontado[lote] ?? 0));
        expect(despues[lote], lote).toBeGreaterThanOrEqual(0);
      }
      // la cantidad de cada item es lo q se pidio de ese producto (repartida entre lotes si hizo falta)
      const pedido = ENTREGAS.flatMap((e) => e.items).reduce((s, i) => s + i.cantidad, 0);
      const cargado = (await Entrega.find().lean()).flatMap((e) => e.items).reduce((s, i) => s + i.cantidad, 0);
      expect(cargado).toBeCloseTo(pedido);
    });

    it("cada lote usado ya habia ingresado y no estaba vencido el dia de la entrega", async () => {
      await up(db(), client());

      for (const entrega of await Entrega.find().populate({ path: "items.lote", populate: { path: "donacion" } })) {
        for (const item of entrega.items) {
          expect(item.lote.donacion.fechaIngreso.getTime()).toBeLessThanOrEqual(entrega.fecha.getTime());
          expect(item.lote.fechaVencimiento.getTime()).toBeGreaterThanOrEqual(entrega.fecha.getTime());
        }
      }
    });

    it("usa primero el lote q vence antes (FEFO), igual q la app", async () => {
      await up(db(), client());

      const leches = await Lote.find().populate("producto").lean();
      const lotesDeLeche = leches.filter((l) => l.producto.nombre === "Leche larga vida");
      const disponible = (cantidad) => lotesDeLeche.find((l) => l.cantidad === cantidad).cantidadDisponible;
      // el de 30 (vencio ayer) aporto a las de hace 6 dias (8) y ayer (6). el de 24 (vence hoy) solo a la de hoy (10)
      expect(disponible(30)).toBe(16);
      expect(disponible(24)).toBe(14);
    });

    it("no usa un lote q todavia no habia ingresado el dia de la entrega", async () => {
      // la donacion con la leche q vencio ayer pasa a haber ingresado hace 5 dias:
      // para la entrega de hace 6 dias ya no hay ningun lote de leche posible
      const [lacteos] = await db().collection("donantes").find({ nombre: "Lácteos del Valle" }).toArray();
      const haceCinco = new Date(Date.now() - 5 * 24 * 60 * 60 * 1000);
      await Donacion.updateOne({ donante: lacteos._id }, { fechaIngreso: haceCinco });

      await expect(up(db(), client())).rejects.toThrow(/^No alcanza el stock de ejemplo para las entregas: Leche larga vida/);
      expect(await Entrega.countDocuments()).toBe(0);
    });

    it("se puede correr dos veces sin duplicar ni descontar dos veces", async () => {
      await up(db(), client());
      const despuesDeUna = await disponiblePorLote();

      await up(db(), client());

      expect(await Entrega.countDocuments()).toBe(ENTREGAS.length);
      expect(await disponiblePorLote()).toEqual(despuesDeUna);
    });

    it("si alguien ya uso ese stock desde la app, corta con un mensaje claro y no carga nada", async () => {
      const [comedor] = await db().collection("organizaciones").find().limit(1).toArray();
      const [agua] = await db().collection("productos").find({ nombre: "Agua mineral" }).toArray();
      await request(app)
        .post("/api/entregas")
        .set("Authorization", COORDINADOR)
        .send({ organizacion: comedor._id, items: [{ producto: agua._id, cantidad: 48 }] });
      const antes = await disponiblePorLote();

      await expect(up(db(), client())).rejects.toThrow(/^No alcanza el stock de ejemplo para las entregas: Agua mineral/);

      expect(await Entrega.countDocuments()).toBe(1);
      expect(await disponiblePorLote()).toEqual(antes);
    });

    it("down devuelve el stock y borra SOLO sus entregas: una cargada por la app queda", async () => {
      const [comedor] = await db().collection("organizaciones").find().limit(1).toArray();
      const [arroz] = await db().collection("productos").find({ nombre: "Arroz" }).toArray();
      await request(app)
        .post("/api/entregas")
        .set("Authorization", COORDINADOR)
        .send({ organizacion: comedor._id, items: [{ producto: arroz._id, cantidad: 2 }] });
      const antes = await disponiblePorLote();
      await up(db(), client());

      await down(db(), client());

      expect(await Entrega.countDocuments()).toBe(1);
      expect(await disponiblePorLote()).toEqual(antes);
      expect(await Donacion.countDocuments()).toBe(donaciones.DONACIONES.length);
    });
  });
});
