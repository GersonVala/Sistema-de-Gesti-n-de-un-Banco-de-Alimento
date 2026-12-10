// tests de /api/usuarios/voluntarios: el buscador para asignar voluntarios a una campaña (solo el coordinador)
import { describe, expect, it } from "vitest";
import request from "supertest";
import { app } from "../app.js";
import { ROL, Usuario } from "../models/usuario.model.js";
import { COORDINADOR, VOLUNTARIO } from "../test/tokens.js";

const URL = "/api/usuarios/voluntarios";

async function cargar() {
  await Usuario.create([
    { nombre: "beto Díaz", email: "beto@mail.com", password: "secreta123", rol: ROL.VOLUNTARIO },
    { nombre: "Ana Sosa", email: "ana@mail.com", password: "secreta123", rol: ROL.VOLUNTARIO },
    { nombre: "Coordi", email: "coordi@mail.com", password: "secreta123", rol: ROL.COORDINADOR },
  ]);
}

describe("GET /api/usuarios/voluntarios", () => {
  it("sin token 401, y el voluntario no puede (403)", async () => {
    expect((await request(app).get(URL)).status).toBe(401);
    expect((await request(app).get(URL).set("Authorization", VOLUNTARIO)).status).toBe(403);
  });

  it("devuelve SOLO voluntarios, por orden alfabetico, con nombre y email (sin la contraseña)", async () => {
    await cargar();

    const res = await request(app).get(URL).set("Authorization", COORDINADOR);

    expect(res.status).toBe(200);
    expect(res.body.total).toBe(2);
    expect(res.body.voluntarios.map((v: { nombre: string }) => v.nombre)).toEqual(["Ana Sosa", "beto Díaz"]);
    expect(Object.keys(res.body.voluntarios[0]).sort()).toEqual(["_id", "email", "nombre"]);
  });

  it("busca por nombre o por email", async () => {
    await cargar();

    const porNombre = await request(app).get(`${URL}?busqueda=sosa`).set("Authorization", COORDINADOR);
    const porEmail = await request(app).get(`${URL}?busqueda=beto@`).set("Authorization", COORDINADOR);

    expect(porNombre.body.voluntarios.map((v: { nombre: string }) => v.nombre)).toEqual(["Ana Sosa"]);
    expect(porEmail.body.voluntarios.map((v: { nombre: string }) => v.nombre)).toEqual(["beto Díaz"]);
  });
});
