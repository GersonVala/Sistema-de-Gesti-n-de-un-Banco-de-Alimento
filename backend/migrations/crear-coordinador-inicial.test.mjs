// tests de la migracion del coordinador inicial, contra la base en memoria
// es JS (no TS) como la migracion. corre con vitest igual q los demas
// termina en .mjs (no .js) para q migrate-mongo no lo confunda con una migracion
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import mongoose from "mongoose";
import request from "supertest";
import { down, up } from "./20261209234202-crear-coordinador-inicial.js";
import { app } from "../src/app.ts";

// la migracion recibe el "db" del driver de mongo. mongoose usa el mismo driver por dentro y me lo presta
const db = () => mongoose.connection.db;
const usuarios = () => db().collection("usuarios");

describe("migracion crear-coordinador-inicial", () => {
  // stubEnv = pongo variables de entorno solo para estos tests, y unstubAllEnvs las saca despues
  beforeEach(() => {
    vi.stubEnv("COORDINADOR_NOMBRE", "Coordinación Fundación SI");
    vi.stubEnv("COORDINADOR_EMAIL", "  Coordinacion@FundacionSI.org ");
    vi.stubEnv("COORDINADOR_PASSWORD", "clave1234");
  });
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("crea un COORDINADOR con la contraseña hasheada y el email normalizado", async () => {
    await up(db());

    const coordinador = await usuarios().findOne({ email: "coordinacion@fundacionsi.org" });
    expect(coordinador).toMatchObject({ nombre: "Coordinación Fundación SI", rol: "COORDINADOR" });
    expect(coordinador.password).toMatch(/^\$2b\$10\$/);
    expect(coordinador.createdAt).toBeInstanceOf(Date);
  });

  // el test mas importante: la migracion NO pasa por mongoose (no corre el pre save),
  // si no hasheara a mano, este login fallaria
  it("el coordinador creado puede hacer login y recibe rol COORDINADOR", async () => {
    await up(db());

    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: "coordinacion@fundacionsi.org", password: "clave1234" });

    expect(res.status).toBe(200);
    expect(res.body.usuario.rol).toBe("COORDINADOR");
  });

  it("si el email ya existe no crea otro", async () => {
    await up(db());
    await up(db());

    expect(await usuarios().countDocuments()).toBe(1);
  });

  it("down borra el coordinador q creo", async () => {
    await up(db());

    await down(db());

    expect(await usuarios().countDocuments()).toBe(0);
  });

  it("falla con un mensaje claro si falta una variable en el .env", async () => {
    vi.stubEnv("COORDINADOR_PASSWORD", "");

    await expect(up(db())).rejects.toThrow("Falta la variable de entorno COORDINADOR_PASSWORD en el .env");
  });

  it("no acepta una contraseña debil para el coordinador", async () => {
    vi.stubEnv("COORDINADOR_PASSWORD", "corta");

    await expect(up(db())).rejects.toThrow("COORDINADOR_PASSWORD tiene que tener al menos 8 caracteres, con letras y números");
  });
});
