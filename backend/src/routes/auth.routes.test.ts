// tests de integracion de /api/auth: le pego a la app real con supertest contra la base en memoria
import { beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import jwt from "jsonwebtoken";
import { app } from "../app.js";
import { ROL, Usuario } from "../models/usuario.model.js";
import { ESTADO_SOLICITUD, SolicitudRestablecimiento } from "../models/solicitud-restablecimiento.model.js";

const nuevo = { nombre: "Ana Pérez", email: "ana@mail.com", password: "clave1234" };

// init espera a q mongo cree el indice unique del email (sino el test del duplicado no lo detecta)
beforeAll(async () => {
  await Usuario.init();
});

describe("POST /api/auth/registro", () => {
  it("crea un voluntario y responde 201 sin la contraseña", async () => {
    const res = await request(app).post("/api/auth/registro").send(nuevo);

    expect(res.status).toBe(201);
    expect(res.body.usuario).toMatchObject({ nombre: "Ana Pérez", email: "ana@mail.com", rol: ROL.VOLUNTARIO });
    expect(res.body.usuario._id).toBeDefined();
    // la contraseña (ni siquiera el hash) nunca sale del back
    expect(res.body.usuario.password).toBeUndefined();
  });

  it("ignora el rol q mande el cliente y siempre crea VOLUNTARIO", async () => {
    // Arrange + Act: alguien intenta registrarse como coordinador desde postman
    const res = await request(app)
      .post("/api/auth/registro")
      .send({ ...nuevo, rol: ROL.COORDINADOR });

    // Assert: se creo igual, pero como voluntario
    expect(res.status).toBe(201);
    const enBase = await Usuario.findOne({ email: "ana@mail.com" }).orFail();
    expect(enBase.rol).toBe(ROL.VOLUNTARIO);
  });

  it("responde 409 si el email ya esta registrado", async () => {
    await request(app).post("/api/auth/registro").send(nuevo);

    const res = await request(app).post("/api/auth/registro").send(nuevo);

    expect(res.status).toBe(409);
    expect(res.body).toEqual({ error: "Ya existe un registro con ese email" });
  });

  it("responde 400 si la contraseña no tiene letras y numeros", async () => {
    const res = await request(app)
      .post("/api/auth/registro")
      .send({ ...nuevo, password: "soloLetras" });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: "La contraseña tiene que tener al menos una letra y un número" });
  });

  it("responde 400 con el detalle si faltan datos", async () => {
    const res = await request(app).post("/api/auth/registro").send({ email: "ana@mail.com", password: "clave1234" });

    expect(res.status).toBe(400);
    expect(res.body.detalles).toContain("El nombre es obligatorio");
  });
});

describe("POST /api/auth/login", () => {
  // antes de cada login hace falta un usuario registrado (la base se vacia despues de cada test)
  async function registrar() {
    await request(app).post("/api/auth/registro").send(nuevo);
  }

  it("responde 200 con un token q tiene el id y el rol del usuario", async () => {
    await registrar();

    const res = await request(app).post("/api/auth/login").send({ email: nuevo.email, password: nuevo.password });

    expect(res.status).toBe(200);
    expect(res.body.usuario).toMatchObject({ email: "ana@mail.com", rol: ROL.VOLUNTARIO });
    // verifico el token con el mismo secreto q usa el back en los tests (vitest.config.ts)
    const datos = jwt.verify(res.body.token, process.env.JWT_SECRET ?? "") as { id: string; rol: string };
    expect(datos.id).toBe(res.body.usuario._id);
    expect(datos.rol).toBe(ROL.VOLUNTARIO);
  });

  it("acepta el email con mayusculas o espacios", async () => {
    await registrar();

    const res = await request(app).post("/api/auth/login").send({ email: "  ANA@mail.com ", password: nuevo.password });

    expect(res.status).toBe(200);
  });

  // it.each: los 2 casos tienen q dar EXACTAMENTE la misma respuesta
  // asi nadie puede averiguar q emails estan registrados probando de a uno
  it.each([
    ["la contraseña esta mal", "ana@mail.com", "otraClave99"],
    ["el email no existe", "nadie@mail.com", "clave1234"],
  ])("responde 401 'Credenciales inválidas' si %s", async (_caso, email, password) => {
    await registrar();

    const res = await request(app).post("/api/auth/login").send({ email, password });

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: "Credenciales inválidas" });
  });

  it("responde 400 si el email no es un texto (intento de inyeccion NoSQL)", async () => {
    await registrar();

    // { "$gt": "" } en mongo significa "cualquier email mayor q vacio" = el primer usuario q encuentre
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: { $gt: "" }, password: nuevo.password });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: "El email y la contraseña son obligatorios" });
  });
});

describe("GET /api/auth/yo", () => {
  // registra y loguea, devuelve el token (como haria el front)
  async function loguear(): Promise<string> {
    await request(app).post("/api/auth/registro").send(nuevo);
    const res = await request(app).post("/api/auth/login").send({ email: nuevo.email, password: nuevo.password });
    return res.body.token;
  }

  it("responde 200 con el usuario del token", async () => {
    const token = await loguear();

    const res = await request(app).get("/api/auth/yo").set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.usuario).toMatchObject({ nombre: "Ana Pérez", email: "ana@mail.com", rol: ROL.VOLUNTARIO });
    expect(res.body.usuario.password).toBeUndefined();
  });

  it("responde 401 sin token", async () => {
    const res = await request(app).get("/api/auth/yo");

    expect(res.status).toBe(401);
  });

  it("responde 401 si el usuario del token ya no existe (lo borraron)", async () => {
    // Arrange: el token es valido pero el usuario se borro despues del login
    const token = await loguear();
    await Usuario.deleteMany({});

    const res = await request(app).get("/api/auth/yo").set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: "El usuario ya no existe" });
  });
});

describe("POST /api/auth/recuperar", () => {
  // la respuesta tiene q ser IGUAL exista o no el email
  const respuestaEsperada = {
    mensaje: "Si el email está registrado, un coordinador va a recibir tu pedido y te va a asignar una contraseña nueva.",
  };

  it("responde 202 y crea una solicitud pendiente si el email existe", async () => {
    await request(app).post("/api/auth/registro").send(nuevo);

    const res = await request(app).post("/api/auth/recuperar").send({ email: " ANA@mail.com" });

    // 202 Accepted = recibido, se va a procesar despues (lo resuelve un coordinador)
    expect(res.status).toBe(202);
    expect(res.body).toEqual(respuestaEsperada);
    const solicitudes = await SolicitudRestablecimiento.find().populate("usuario");
    expect(solicitudes).toHaveLength(1);
    expect(solicitudes[0]?.estado).toBe(ESTADO_SOLICITUD.PENDIENTE);
  });

  it("responde EXACTAMENTE lo mismo si el email no existe, y no crea nada", async () => {
    const res = await request(app).post("/api/auth/recuperar").send({ email: "nadie@mail.com" });

    expect(res.status).toBe(202);
    expect(res.body).toEqual(respuestaEsperada);
    expect(await SolicitudRestablecimiento.countDocuments()).toBe(0);
  });

  it("no duplica la solicitud si ya habia una pendiente", async () => {
    await request(app).post("/api/auth/registro").send(nuevo);

    await request(app).post("/api/auth/recuperar").send({ email: nuevo.email });
    await request(app).post("/api/auth/recuperar").send({ email: nuevo.email });

    expect(await SolicitudRestablecimiento.countDocuments()).toBe(1);
  });

  it.each([
    ["no viene el email", {}],
    ["el email no es texto (inyeccion)", { email: { $gt: "" } }],
  ])("responde 400 si %s", async (_caso, body) => {
    const res = await request(app).post("/api/auth/recuperar").send(body);

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: "El email es obligatorio" });
  });
});
