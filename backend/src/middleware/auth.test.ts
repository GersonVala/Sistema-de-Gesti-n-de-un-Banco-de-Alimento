// tests de requireAuth y requireRol con una app chiquita de prueba
// no hace falta base: los middlewares solo miran el token
import { describe, expect, it } from "vitest";
import express from "express";
import request from "supertest";
import jwt from "jsonwebtoken";
import { requireAuth, requireRol } from "./auth.js";
import { manejarErrores } from "./errores.js";
import { ROL, type Rol } from "../models/usuario.model.js";

const SECRETO = process.env.JWT_SECRET ?? "";
const ID = "6b19e5c871d73fae4cf6cc9e";

// arma un token como lo haria el login (o uno trucho, segun lo q le pase)
function token(rol: Rol, secreto = SECRETO, extra: object = {}) {
  return jwt.sign({ id: ID, rol, ...extra }, secreto);
}

// la app de prueba: una ruta para cualquier logueado y otra solo para coordinadores
const app = express();
app.get("/privada", requireAuth, (req, res) => {
  res.json({ usuario: req.usuario });
});
app.get("/solo-coordinador", requireAuth, requireRol(ROL.COORDINADOR), (_req, res) => {
  res.json({ ok: true });
});
app.use(manejarErrores);

describe("requireAuth", () => {
  it("deja pasar con un token valido y deja el usuario en req.usuario", async () => {
    const res = await request(app).get("/privada").set("Authorization", `Bearer ${token(ROL.VOLUNTARIO)}`);

    expect(res.status).toBe(200);
    expect(res.body.usuario).toMatchObject({ id: ID, rol: ROL.VOLUNTARIO });
  });

  it("responde 401 si no viene el token", async () => {
    const res = await request(app).get("/privada");

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: "Tenés que iniciar sesión" });
  });

  // it.each: todos estos tokens truchos tienen q dar el mismo 401
  it.each([
    ["sin la palabra Bearer", () => token(ROL.VOLUNTARIO)],
    ["con un texto q no es un token", () => "Bearer cualquier-cosa"],
    ["firmado con otro secreto (falsificado)", () => `Bearer ${token(ROL.COORDINADOR, "secreto-del-atacante")}`],
    ["sin id ni rol adentro", () => `Bearer ${jwt.sign({ hola: "mundo" }, SECRETO)}`],
  ])("responde 401 'Token inválido' con un token %s", async (_caso, header) => {
    const res = await request(app).get("/privada").set("Authorization", header());

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: "Token inválido" });
  });

  it("responde 401 con un mensaje propio si el token vencio", async () => {
    // exp = cuando vence, en segundos desde 1970. le pongo hace un minuto
    const vencido = token(ROL.VOLUNTARIO, SECRETO, { exp: Math.floor(Date.now() / 1000) - 60 });

    const res = await request(app).get("/privada").set("Authorization", `Bearer ${vencido}`);

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: "Tu sesión venció, ingresá de nuevo" });
  });
});

describe("requireRol", () => {
  it("responde 403 si el rol no esta permitido", async () => {
    const res = await request(app).get("/solo-coordinador").set("Authorization", `Bearer ${token(ROL.VOLUNTARIO)}`);

    expect(res.status).toBe(403);
    expect(res.body).toEqual({ error: "No tenés permiso para hacer esto" });
  });

  it("deja pasar si el rol esta permitido", async () => {
    const res = await request(app).get("/solo-coordinador").set("Authorization", `Bearer ${token(ROL.COORDINADOR)}`);

    expect(res.status).toBe(200);
  });
});
