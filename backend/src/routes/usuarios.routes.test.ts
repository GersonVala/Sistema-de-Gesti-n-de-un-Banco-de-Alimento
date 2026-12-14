// tests de /api/usuarios: el buscador de voluntarios (para las campañas) y la gestion de usuarios (solo el coordinador)
import { describe, expect, it } from "vitest";
import request from "supertest";
import { Types } from "mongoose";
import { app } from "../app.js";
import { ROL, Usuario } from "../models/usuario.model.js";
import { COORDINADOR, VOLUNTARIO, tokenDe } from "../test/tokens.js";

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

const USUARIOS = "/api/usuarios";

async function cargarUsuarios() {
  const [coordi, ana, beto] = await Usuario.create([
    { nombre: "Coordi Pérez", email: "coordi@mail.com", password: "secreta123", rol: ROL.COORDINADOR },
    { nombre: "Ana Sosa", email: "ana@mail.com", password: "secreta123", rol: ROL.VOLUNTARIO },
    { nombre: "beto Díaz", email: "beto@mail.com", password: "secreta123", rol: ROL.VOLUNTARIO },
  ]);
  return { coordi: coordi!, ana: ana!, beto: beto! };
}

describe("GET /api/usuarios", () => {
  it("sin token 401, y el voluntario no puede (403)", async () => {
    expect((await request(app).get(USUARIOS)).status).toBe(401);
    expect((await request(app).get(USUARIOS).set("Authorization", VOLUNTARIO)).status).toBe(403);
  });

  it("lista todos los usuarios por orden alfabetico, con su rol y sin la contraseña", async () => {
    await cargarUsuarios();

    const res = await request(app).get(USUARIOS).set("Authorization", COORDINADOR);

    expect(res.status).toBe(200);
    expect(res.body.total).toBe(3);
    expect(res.body.usuarios.map((u: { nombre: string; rol: string }) => [u.nombre, u.rol])).toEqual([
      ["Ana Sosa", "VOLUNTARIO"],
      ["beto Díaz", "VOLUNTARIO"],
      ["Coordi Pérez", "COORDINADOR"],
    ]);
    expect(Object.keys(res.body.usuarios[0]).sort()).toEqual(["_id", "email", "nombre", "rol"]);
  });

  it("filtra por rol y busca por nombre o email, y pagina", async () => {
    await cargarUsuarios();

    const coordinadores = await request(app).get(`${USUARIOS}?rol=COORDINADOR`).set("Authorization", COORDINADOR);
    const porEmail = await request(app).get(`${USUARIOS}?busqueda=beto@`).set("Authorization", COORDINADOR);
    const pagina2 = await request(app).get(`${USUARIOS}?pagina=2&limite=2`).set("Authorization", COORDINADOR);
    const rolMal = await request(app).get(`${USUARIOS}?rol=ADMIN`).set("Authorization", COORDINADOR);

    expect(coordinadores.body.usuarios.map((u: { nombre: string }) => u.nombre)).toEqual(["Coordi Pérez"]);
    expect(porEmail.body.usuarios.map((u: { nombre: string }) => u.nombre)).toEqual(["beto Díaz"]);
    expect(pagina2.body.usuarios.map((u: { nombre: string }) => u.nombre)).toEqual(["Coordi Pérez"]);
    expect(rolMal.status).toBe(400);
    expect(rolMal.body.error).toBe("El rol ADMIN no existe");
  });
});

describe("POST /api/usuarios", () => {
  const nuevo = { nombre: "Carla Paz", email: "Carla@Mail.com", password: "clave1234", rol: "COORDINADOR" };

  it("solo el coordinador da de alta (403 el voluntario)", async () => {
    expect((await request(app).post(USUARIOS).set("Authorization", VOLUNTARIO).send(nuevo)).status).toBe(403);
  });

  it("crea un usuario con el rol elegido (ej otro coordinador): 201, sin la contraseña, y la guarda hasheada", async () => {
    const res = await request(app).post(USUARIOS).set("Authorization", COORDINADOR).send(nuevo);

    expect(res.status).toBe(201);
    expect(res.body.usuario).toMatchObject({ nombre: "Carla Paz", email: "carla@mail.com", rol: "COORDINADOR" });
    expect(res.body.usuario.password).toBeUndefined();
    const guardado = await Usuario.findOne({ email: "carla@mail.com" }).select("+password");
    expect(guardado!.password).not.toBe("clave1234");
    // y puede entrar con esa contraseña
    const login = await request(app).post("/api/auth/login").send({ email: "carla@mail.com", password: "clave1234" });
    expect(login.status).toBe(200);
  });

  it("valida: contraseña con letra y numero, rol que exista, email unico", async () => {
    await cargarUsuarios();

    const sinNumero = await request(app).post(USUARIOS).set("Authorization", COORDINADOR).send({ ...nuevo, password: "solamenteletras" });
    const rolMal = await request(app).post(USUARIOS).set("Authorization", COORDINADOR).send({ ...nuevo, rol: "ADMIN" });
    const repetido = await request(app).post(USUARIOS).set("Authorization", COORDINADOR).send({ ...nuevo, email: "ANA@mail.com" });

    expect(sinNumero.status).toBe(400);
    expect(sinNumero.body.error).toBe("La contraseña tiene que tener al menos una letra y un número");
    expect(rolMal.status).toBe(400);
    expect(repetido.status).toBe(409);
  });
});

describe("PUT /api/usuarios/:id", () => {
  it("solo el coordinador edita (403 el voluntario)", async () => {
    const { ana } = await cargarUsuarios();
    const res = await request(app).put(`${USUARIOS}/${ana._id}`).set("Authorization", VOLUNTARIO).send({ nombre: "Ana", email: "ana@mail.com", rol: "VOLUNTARIO" });
    expect(res.status).toBe(403);
  });

  it("cambia nombre, email y rol: un voluntario pasa a coordinador (y su contraseña no se toca)", async () => {
    const { coordi, ana } = await cargarUsuarios();

    const res = await request(app)
      .put(`${USUARIOS}/${ana._id}`)
      .set("Authorization", tokenDe(coordi))
      .send({ nombre: "Ana María Sosa", email: "ana.sosa@mail.com", rol: "COORDINADOR", password: "otraclave99" });

    expect(res.status).toBe(200);
    expect(res.body.usuario).toMatchObject({ nombre: "Ana María Sosa", email: "ana.sosa@mail.com", rol: "COORDINADOR" });
    // la contraseña no se cambia desde aca (eso es con las solicitudes): entra con la de siempre
    const login = await request(app).post("/api/auth/login").send({ email: "ana.sosa@mail.com", password: "secreta123" });
    expect(login.status).toBe(200);
  });

  it("no te podes cambiar tu propio rol (perderias el acceso a esta pantalla)", async () => {
    const { coordi } = await cargarUsuarios();
    await Usuario.create({ nombre: "Otro Coordi", email: "otro@mail.com", password: "secreta123", rol: ROL.COORDINADOR });

    const res = await request(app)
      .put(`${USUARIOS}/${coordi._id}`)
      .set("Authorization", tokenDe(coordi))
      .send({ nombre: "Coordi Pérez", email: "coordi@mail.com", rol: "VOLUNTARIO" });

    expect(res.status).toBe(409);
    expect(res.body.error).toBe("No podés cambiar tu propio rol");
    expect((await Usuario.findById(coordi._id))!.rol).toBe("COORDINADOR");
  });

  it("si podes editar tu nombre y email (sin cambiar el rol)", async () => {
    const { coordi } = await cargarUsuarios();

    const res = await request(app)
      .put(`${USUARIOS}/${coordi._id}`)
      .set("Authorization", tokenDe(coordi))
      .send({ nombre: "Coordi P.", email: "coordi@mail.com", rol: "COORDINADOR" });

    expect(res.status).toBe(200);
    expect(res.body.usuario.nombre).toBe("Coordi P.");
  });

  it("no se puede sacar al ultimo coordinador (el sistema quedaria sin nadie q lo administre)", async () => {
    const { coordi } = await cargarUsuarios();

    // el pedido lo hace otro coordinador (token de alguien q ya no esta en la base, ej uno q bajaron)
    const res = await request(app)
      .put(`${USUARIOS}/${coordi._id}`)
      .set("Authorization", COORDINADOR)
      .send({ nombre: "Coordi Pérez", email: "coordi@mail.com", rol: "VOLUNTARIO" });

    expect(res.status).toBe(409);
    expect(res.body.error).toBe("Tiene que quedar al menos un coordinador");
  });

  it("con dos coordinadores, uno puede pasar al otro a voluntario", async () => {
    const { coordi } = await cargarUsuarios();
    const otro = await Usuario.create({ nombre: "Otro Coordi", email: "otro@mail.com", password: "secreta123", rol: ROL.COORDINADOR });

    const res = await request(app)
      .put(`${USUARIOS}/${otro._id}`)
      .set("Authorization", tokenDe(coordi))
      .send({ nombre: "Otro Coordi", email: "otro@mail.com", rol: "VOLUNTARIO" });

    expect(res.status).toBe(200);
    expect(res.body.usuario.rol).toBe("VOLUNTARIO");
  });

  it("404 si el usuario no existe, 409 si el email ya es de otro", async () => {
    const { ana } = await cargarUsuarios();
    const noExiste = await request(app)
      .put(`${USUARIOS}/${new Types.ObjectId()}`)
      .set("Authorization", COORDINADOR)
      .send({ nombre: "X", email: "x@mail.com", rol: "VOLUNTARIO" });
    const repetido = await request(app)
      .put(`${USUARIOS}/${ana._id}`)
      .set("Authorization", COORDINADOR)
      .send({ nombre: "Ana Sosa", email: "beto@mail.com", rol: "VOLUNTARIO" });

    expect(noExiste.status).toBe(404);
    expect(noExiste.body.error).toBe("No existe el usuario");
    expect(repetido.status).toBe(409);
  });
});
