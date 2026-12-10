// tests de integracion de /api/donantes: le pego a la app real con supertest contra la base en memoria
import { describe, expect, it } from "vitest";
import request from "supertest";
import { Types } from "mongoose";
import { app } from "../app.js";
import { Donante, TIPO_DONANTE } from "../models/donante.model.js";
import { Donacion } from "../models/donacion.model.js";
import { COORDINADOR, VOLUNTARIO } from "../test/tokens.js";

const URL = "/api/donantes";
const supermercado = { nombre: "Supermercado Día", tipo: TIPO_DONANTE.EMPRESA, email: "dona@dia.com", telefono: "11 4567-8901" };

// crea N donantes "Donante 01", "Donante 02"... (con el 0 adelante para q el orden alfabetico sea el numerico)
async function crearVarios(cantidad: number) {
  const datos = Array.from({ length: cantidad }, (_, i) => ({
    nombre: `Donante ${String(i + 1).padStart(2, "0")}`,
    tipo: i % 2 === 0 ? TIPO_DONANTE.PARTICULAR : TIPO_DONANTE.EMPRESA,
  }));
  await Donante.insertMany(datos);
}

describe("todas las rutas de donantes piden sesion", () => {
  it.each([
    ["get", URL],
    ["get", `${URL}/${new Types.ObjectId()}`],
    ["post", URL],
    ["put", `${URL}/${new Types.ObjectId()}`],
    ["delete", `${URL}/${new Types.ObjectId()}`],
  ] as const)("%s %s sin token responde 401", async (metodo, url) => {
    const res = await request(app)[metodo](url);

    expect(res.status).toBe(401);
  });
});

describe("GET /api/donantes (listado paginado y con filtros)", () => {
  it("devuelve una pagina ordenada por nombre, con el total para armar la paginacion", async () => {
    await crearVarios(12);

    const res = await request(app).get(`${URL}?pagina=2&limite=5`).set("Authorization", VOLUNTARIO);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ total: 12, pagina: 2, limite: 5 });
    expect(res.body.donantes.map((d: { nombre: string }) => d.nombre)).toEqual([
      "Donante 06",
      "Donante 07",
      "Donante 08",
      "Donante 09",
      "Donante 10",
    ]);
  });

  it("sin parametros arranca en la pagina 1 de a 10", async () => {
    await crearVarios(12);

    const res = await request(app).get(URL).set("Authorization", VOLUNTARIO);

    expect(res.body).toMatchObject({ total: 12, pagina: 1, limite: 10 });
    expect(res.body.donantes).toHaveLength(10);
  });

  it("ordena sin importar mayusculas ni tildes (como lo ordenaria una persona)", async () => {
    await Donante.insertMany([
      { nombre: "beto", tipo: TIPO_DONANTE.PARTICULAR },
      { nombre: "Ángela", tipo: TIPO_DONANTE.PARTICULAR },
      { nombre: "Carlos", tipo: TIPO_DONANTE.PARTICULAR },
    ]);

    const res = await request(app).get(URL).set("Authorization", VOLUNTARIO);

    expect(res.body.donantes.map((d: { nombre: string }) => d.nombre)).toEqual(["Ángela", "beto", "Carlos"]);
  });

  it("filtra por tipo y el total cuenta solo los filtrados", async () => {
    await crearVarios(12);

    const res = await request(app).get(`${URL}?tipo=EMPRESA`).set("Authorization", VOLUNTARIO);

    expect(res.body.total).toBe(6);
    expect(res.body.donantes.every((d: { tipo: string }) => d.tipo === TIPO_DONANTE.EMPRESA)).toBe(true);
  });

  it("busca por parte del nombre, sin importar mayusculas", async () => {
    await Donante.create(supermercado);
    await crearVarios(3);

    const res = await request(app).get(`${URL}?busqueda=MERCADO`).set("Authorization", VOLUNTARIO);

    expect(res.body.total).toBe(1);
    expect(res.body.donantes[0].nombre).toBe("Supermercado Día");
  });

  it("los caracteres especiales de la busqueda se buscan tal cual (no rompen ni hacen de comodin)", async () => {
    await Donante.insertMany([
      { nombre: "Almacén (centro)", tipo: TIPO_DONANTE.EMPRESA },
      { nombre: "AxB", tipo: TIPO_DONANTE.EMPRESA },
    ]);

    // en una expresion regular "(" sin cerrar es un error y "." es "cualquier caracter"
    const conParentesis = await request(app).get(`${URL}?busqueda=${encodeURIComponent("(centro")}`).set("Authorization", VOLUNTARIO);
    const conPunto = await request(app).get(`${URL}?busqueda=A.B`).set("Authorization", VOLUNTARIO);

    expect(conParentesis.status).toBe(200);
    expect(conParentesis.body.total).toBe(1);
    expect(conPunto.body.total).toBe(0);
  });

  it.each([
    ["pagina=0", "La página tiene que ser un número entero mayor a 0"],
    ["pagina=abc", "La página tiene que ser un número entero mayor a 0"],
    ["pagina=1.5", "La página tiene que ser un número entero mayor a 0"],
    ["limite=0", "El límite tiene que ser un número entero entre 1 y 50"],
    ["limite=51", "El límite tiene que ser un número entero entre 1 y 50"],
    ["tipo=OTRO", "El tipo OTRO no existe"],
  ])("con %s responde 400", async (query, mensaje) => {
    const res = await request(app).get(`${URL}?${query}`).set("Authorization", VOLUNTARIO);

    expect(res.status).toBe(400);
    expect(res.body.error).toBe(mensaje);
  });
});

describe("GET /api/donantes/:id", () => {
  it("devuelve el donante", async () => {
    const creado = await Donante.create(supermercado);

    const res = await request(app).get(`${URL}/${creado._id}`).set("Authorization", VOLUNTARIO);

    expect(res.status).toBe(200);
    expect(res.body.donante).toMatchObject(supermercado);
  });

  it("responde 404 si no existe", async () => {
    const res = await request(app).get(`${URL}/${new Types.ObjectId()}`).set("Authorization", VOLUNTARIO);

    expect(res.status).toBe(404);
    expect(res.body.error).toBe("No existe el donante");
  });

  it("responde 400 si el id no tiene formato valido", async () => {
    const res = await request(app).get(`${URL}/cualquier-cosa`).set("Authorization", VOLUNTARIO);

    expect(res.status).toBe(400);
  });
});

describe("POST /api/donantes", () => {
  it("un voluntario puede crear un donante (lo necesita al registrar una donacion)", async () => {
    const res = await request(app).post(URL).set("Authorization", VOLUNTARIO).send(supermercado);

    expect(res.status).toBe(201);
    expect(res.body.donante).toMatchObject(supermercado);
    expect(await Donante.countDocuments()).toBe(1);
  });

  it("el email y el telefono son opcionales", async () => {
    const res = await request(app)
      .post(URL)
      .set("Authorization", VOLUNTARIO)
      .send({ nombre: "Juan Gómez", tipo: TIPO_DONANTE.PARTICULAR });

    expect(res.status).toBe(201);
  });

  it("ignora los campos q no son del donante (ej un _id o fechas inventadas)", async () => {
    const res = await request(app)
      .post(URL)
      .set("Authorization", VOLUNTARIO)
      .send({ ...supermercado, createdAt: "2000-01-01", esAdmin: true });

    const enBase = await Donante.findById(res.body.donante._id).orFail();
    expect((enBase.get("createdAt") as Date).getFullYear()).not.toBe(2000);
    expect(enBase.get("esAdmin")).toBeUndefined();
  });

  it.each([
    [{ tipo: TIPO_DONANTE.EMPRESA }, "El nombre es obligatorio"],
    [{ nombre: "Ana" }, "El tipo es obligatorio"],
    [{ nombre: "Ana", tipo: "ONG" }, "El tipo ONG no existe"],
    [{ nombre: "Ana", tipo: TIPO_DONANTE.PARTICULAR, email: "ana-sin-arroba" }, "El email no es válido"],
    [{ nombre: "Ana", tipo: TIPO_DONANTE.PARTICULAR, telefono: "llamame" }, "El teléfono no es válido"],
  ])("con %o responde 400 con el detalle", async (datos, detalle) => {
    const res = await request(app).post(URL).set("Authorization", VOLUNTARIO).send(datos);

    expect(res.status).toBe(400);
    expect(res.body.detalles).toContain(detalle);
  });
});

describe("PUT /api/donantes/:id", () => {
  it("el coordinador lo edita y recibe el donante actualizado", async () => {
    const creado = await Donante.create(supermercado);

    const res = await request(app)
      .put(`${URL}/${creado._id}`)
      .set("Authorization", COORDINADOR)
      .send({ ...supermercado, telefono: "11 1111-2222" });

    expect(res.status).toBe(200);
    expect(res.body.donante.telefono).toBe("11 1111-2222");
    expect((await Donante.findById(creado._id).orFail()).telefono).toBe("11 1111-2222");
  });

  it("PUT reemplaza todo: si no manda el email, queda sin email", async () => {
    const creado = await Donante.create(supermercado);

    await request(app)
      .put(`${URL}/${creado._id}`)
      .set("Authorization", COORDINADOR)
      .send({ nombre: "Supermercado Día", tipo: TIPO_DONANTE.EMPRESA });

    expect((await Donante.findById(creado._id).orFail()).email).toBeUndefined();
  });

  it("valida igual q al crear", async () => {
    const creado = await Donante.create(supermercado);

    const res = await request(app)
      .put(`${URL}/${creado._id}`)
      .set("Authorization", COORDINADOR)
      .send({ ...supermercado, tipo: "ONG" });

    expect(res.status).toBe(400);
    expect(res.body.detalles).toContain("El tipo ONG no existe");
  });

  it("un voluntario NO puede editar (403) y el donante no cambia", async () => {
    const creado = await Donante.create(supermercado);

    const res = await request(app)
      .put(`${URL}/${creado._id}`)
      .set("Authorization", VOLUNTARIO)
      .send({ ...supermercado, nombre: "Cambiado" });

    expect(res.status).toBe(403);
    expect((await Donante.findById(creado._id).orFail()).nombre).toBe("Supermercado Día");
  });

  it("responde 404 si no existe", async () => {
    const res = await request(app).put(`${URL}/${new Types.ObjectId()}`).set("Authorization", COORDINADOR).send(supermercado);

    expect(res.status).toBe(404);
  });
});

describe("DELETE /api/donantes/:id", () => {
  it("el coordinador lo borra: 204 y ya no esta", async () => {
    const creado = await Donante.create(supermercado);

    const res = await request(app).delete(`${URL}/${creado._id}`).set("Authorization", COORDINADOR);

    expect(res.status).toBe(204);
    expect(await Donante.findById(creado._id)).toBeNull();
  });

  it("NO se puede borrar si tiene donaciones (quedarian donaciones sin donante): 409", async () => {
    const creado = await Donante.create(supermercado);
    await Donacion.create({ donante: creado._id });

    const res = await request(app).delete(`${URL}/${creado._id}`).set("Authorization", COORDINADOR);

    expect(res.status).toBe(409);
    expect(res.body.error).toBe("No se puede borrar el donante porque tiene donaciones registradas");
    expect(await Donante.findById(creado._id)).not.toBeNull();
  });

  it("un voluntario NO puede borrar (403)", async () => {
    const creado = await Donante.create(supermercado);

    const res = await request(app).delete(`${URL}/${creado._id}`).set("Authorization", VOLUNTARIO);

    expect(res.status).toBe(403);
    expect(await Donante.findById(creado._id)).not.toBeNull();
  });

  it("responde 404 si no existe", async () => {
    const res = await request(app).delete(`${URL}/${new Types.ObjectId()}`).set("Authorization", COORDINADOR);

    expect(res.status).toBe(404);
  });
});
