// tests de la migracion con campañas de ejemplo, contra la base en memoria
// termina en .mjs (no .js) para q migrate-mongo no lo confunda con una migracion
import { describe, expect, it } from "vitest";
import mongoose from "mongoose";
import request from "supertest";
import jwt from "jsonwebtoken";
import { CAMPANIAS, down, up } from "./20261210070000-datos-ejemplo-campanias.js";
import { app } from "../src/app.ts";
import { env } from "../src/config/env.ts";
import { Campania } from "../src/models/campania.model.ts";
import { Usuario } from "../src/models/usuario.model.ts";

const db = () => mongoose.connection.db;
const COORDINADOR = `Bearer ${jwt.sign({ id: new mongoose.Types.ObjectId().toString(), rol: "COORDINADOR" }, env.JWT_SECRET)}`;
const tokenDe = (usuario) => `Bearer ${jwt.sign({ id: usuario._id.toString(), rol: usuario.rol }, env.JWT_SECRET)}`;

async function crearUsuarios() {
  return Usuario.create([
    { nombre: "Ana Sosa", email: "ana@mail.com", password: "secreta123", rol: "VOLUNTARIO" },
    { nombre: "Beto Díaz", email: "beto@mail.com", password: "secreta123", rol: "VOLUNTARIO" },
    { nombre: "Coordi", email: "coordi@mail.com", password: "secreta123", rol: "COORDINADOR" },
  ]);
}

const contar = async (estado) =>
  (await request(app).get(`/api/campanias?estado=${estado}`).set("Authorization", COORDINADOR)).body.total;

describe("migracion datos-ejemplo-campanias", () => {
  // la migracion usa el driver de mongo directo: NO pasa por las validaciones de mongoose
  it("cada campaña de ejemplo cumple las reglas de la app (fin desde el inicio en adelante)", async () => {
    for (const campania of CAMPANIAS) {
      const documento = new Campania({
        nombre: campania.nombre,
        descripcion: campania.descripcion,
        lugar: campania.lugar,
        fechaInicio: new Date(Date.UTC(2030, 0, 1 + campania.empieza)),
        fechaFin: new Date(Date.UTC(2030, 0, 1 + campania.termina)),
      });
      await expect(documento.validate(), campania.nombre).resolves.toBeUndefined();
    }
  });

  it("hay de todos los estados, y alguna de un solo dia", () => {
    expect(CAMPANIAS.some((c) => c.termina < 0)).toBe(true);
    expect(CAMPANIAS.some((c) => c.empieza <= 0 && c.termina >= 0)).toBe(true);
    expect(CAMPANIAS.some((c) => c.empieza > 0)).toBe(true);
    expect(CAMPANIAS.some((c) => c.empieza === c.termina)).toBe(true);
  });

  it("carga las campañas con fechas relativas a hoy: el filtro por estado las separa", async () => {
    await up(db());

    expect(await Campania.countDocuments()).toBe(CAMPANIAS.length);
    expect(await contar("FINALIZADA")).toBe(CAMPANIAS.filter((c) => c.termina < 0).length);
    expect(await contar("EN_CURSO")).toBe(CAMPANIAS.filter((c) => c.empieza <= 0 && c.termina >= 0).length);
    expect(await contar("PROXIMA")).toBe(CAMPANIAS.filter((c) => c.empieza > 0).length);
  });

  it("sin voluntarios en la base, las campañas quedan sin voluntarios", async () => {
    await up(db());

    expect(await Campania.countDocuments({ voluntarios: { $ne: [] } })).toBe(0);
  });

  it("reparte los voluntarios que ya existen (nunca un coordinador) y cada uno ve las suyas", async () => {
    const [ana, beto, coordi] = await crearUsuarios();

    await up(db());

    const asignados = (await Campania.find().lean()).flatMap((c) => c.voluntarios.map(String));
    expect(asignados).toContain(ana._id.toString());
    expect(asignados).toContain(beto._id.toString());
    expect(asignados).not.toContain(coordi._id.toString());
    const deAna = await request(app).get("/api/campanias").set("Authorization", tokenDe(ana));
    expect(deAna.body.total).toBeGreaterThan(0);
    expect(deAna.body.total).toBeLessThan(CAMPANIAS.length);
  });

  it("se puede correr dos veces sin duplicar nada", async () => {
    await up(db());
    await up(db());

    expect(await Campania.countDocuments()).toBe(CAMPANIAS.length);
  });

  it("down borra SOLO lo que cargo la migracion: una campaña cargada por la app queda", async () => {
    await request(app)
      .post("/api/campanias")
      .set("Authorization", COORDINADOR)
      .send({ nombre: CAMPANIAS[0].nombre, lugar: "Otro lugar", fechaInicio: "2099-01-01", fechaFin: "2099-01-02" });
    await up(db());

    await down(db());

    expect(await Campania.countDocuments()).toBe(1);
  });
});
