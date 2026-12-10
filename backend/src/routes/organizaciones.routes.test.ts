// tests de integracion de /api/organizaciones: le pego a la app real con supertest contra la base en memoria
// el listado usa las mismas utilidades q donantes (paginacion y busqueda), aca pruebo lo propio de organizaciones
import { describe, expect, it } from "vitest";
import request from "supertest";
import { Types } from "mongoose";
import { app } from "../app.js";
import { Organizacion } from "../models/organizacion.model.js";
import { Entrega } from "../models/entrega.model.js";
import { COORDINADOR, VOLUNTARIO } from "../test/tokens.js";

const URL = "/api/organizaciones";
const comedor = { nombre: "Comedor Los Pibes", direccion: "Av. Siempre Viva 742", telefono: "11 4567-8901", personasAsistidas: 120 };

describe("permisos", () => {
  it.each([
    ["get", URL],
    ["post", URL],
    ["put", `${URL}/${new Types.ObjectId()}`],
    ["delete", `${URL}/${new Types.ObjectId()}`],
  ] as const)("%s %s sin token responde 401", async (metodo, url) => {
    expect((await request(app)[metodo](url)).status).toBe(401);
  });

  it("el voluntario puede ver el listado", async () => {
    await Organizacion.create(comedor);

    const res = await request(app).get(URL).set("Authorization", VOLUNTARIO);

    expect(res.status).toBe(200);
    expect(res.body.total).toBe(1);
  });

  it("el voluntario NO puede crear, editar ni borrar (403)", async () => {
    const creada = await Organizacion.create(comedor);

    const crear = await request(app).post(URL).set("Authorization", VOLUNTARIO).send(comedor);
    const editar = await request(app).put(`${URL}/${creada._id}`).set("Authorization", VOLUNTARIO).send(comedor);
    const borrar = await request(app).delete(`${URL}/${creada._id}`).set("Authorization", VOLUNTARIO);

    expect([crear.status, editar.status, borrar.status]).toEqual([403, 403, 403]);
    expect(await Organizacion.countDocuments()).toBe(1);
  });
});

describe("GET /api/organizaciones", () => {
  it("devuelve una pagina ordenada por nombre (sin importar tildes ni mayusculas) con el total", async () => {
    await Organizacion.insertMany([
      { ...comedor, nombre: "merendero Sol" },
      { ...comedor, nombre: "Árbol de Pan" },
      { ...comedor, nombre: "Comedor Norte" },
    ]);

    const res = await request(app).get(`${URL}?limite=2`).set("Authorization", VOLUNTARIO);

    expect(res.body).toMatchObject({ total: 3, pagina: 1, limite: 2 });
    expect(res.body.organizaciones.map((o: { nombre: string }) => o.nombre)).toEqual(["Árbol de Pan", "Comedor Norte"]);
  });

  it("busca por parte del nombre", async () => {
    await Organizacion.insertMany([comedor, { ...comedor, nombre: "Merendero Sol" }]);

    const res = await request(app).get(`${URL}?busqueda=merendero`).set("Authorization", VOLUNTARIO);

    expect(res.body.total).toBe(1);
    expect(res.body.organizaciones[0].nombre).toBe("Merendero Sol");
  });

  it("con una pagina invalida responde 400", async () => {
    const res = await request(app).get(`${URL}?pagina=0`).set("Authorization", VOLUNTARIO);

    expect(res.status).toBe(400);
  });
});

describe("GET /api/organizaciones/:id", () => {
  it("devuelve la organizacion o 404 si no existe", async () => {
    const creada = await Organizacion.create(comedor);

    const existe = await request(app).get(`${URL}/${creada._id}`).set("Authorization", VOLUNTARIO);
    const noExiste = await request(app).get(`${URL}/${new Types.ObjectId()}`).set("Authorization", VOLUNTARIO);

    expect(existe.status).toBe(200);
    expect(existe.body.organizacion).toMatchObject(comedor);
    expect(noExiste.status).toBe(404);
    expect(noExiste.body.error).toBe("No existe la organización");
  });
});

describe("POST /api/organizaciones", () => {
  it("el coordinador la crea (201) y se guarda en la coleccion 'organizaciones'", async () => {
    const res = await request(app).post(URL).set("Authorization", COORDINADOR).send(comedor);

    expect(res.status).toBe(201);
    expect(res.body.organizacion).toMatchObject(comedor);
    // el nombre de la coleccion en mongo (sin esto mongoose la llamaba "organizacions")
    expect(Organizacion.collection.collectionName).toBe("organizaciones");
  });

  it("el telefono es opcional", async () => {
    const { telefono: _sinTelefono, ...sinTelefono } = comedor;

    const res = await request(app).post(URL).set("Authorization", COORDINADOR).send(sinTelefono);

    expect(res.status).toBe(201);
  });

  it("ignora los campos q no son de la organizacion", async () => {
    const res = await request(app)
      .post(URL)
      .set("Authorization", COORDINADOR)
      .send({ ...comedor, verificada: true });

    const enBase = await Organizacion.findById(res.body.organizacion._id).orFail();
    expect(enBase.get("verificada")).toBeUndefined();
  });

  it.each([
    [{ ...comedor, nombre: "" }, "El nombre es obligatorio"],
    [{ ...comedor, direccion: undefined }, "La dirección es obligatoria"],
    [{ ...comedor, personasAsistidas: undefined }, "La cantidad de personas asistidas es obligatoria"],
    [{ ...comedor, personasAsistidas: 0 }, "Tiene que asistir al menos a 1 persona"],
    [{ ...comedor, personasAsistidas: 12.5 }, "La cantidad de personas asistidas tiene que ser un número entero"],
    [{ ...comedor, personasAsistidas: "muchas" }, 'El valor de "personasAsistidas" no es válido'],
    [{ ...comedor, telefono: "llamame" }, "El teléfono no es válido"],
  ])("con datos invalidos responde 400: %o", async (datos, detalle) => {
    const res = await request(app).post(URL).set("Authorization", COORDINADOR).send(datos);

    expect(res.status).toBe(400);
    expect(res.body.detalles).toContain(detalle);
  });
});

describe("PUT /api/organizaciones/:id", () => {
  it("el coordinador la edita", async () => {
    const creada = await Organizacion.create(comedor);

    const res = await request(app)
      .put(`${URL}/${creada._id}`)
      .set("Authorization", COORDINADOR)
      .send({ ...comedor, personasAsistidas: 150 });

    expect(res.status).toBe(200);
    expect((await Organizacion.findById(creada._id).orFail()).personasAsistidas).toBe(150);
  });

  it("valida igual q al crear", async () => {
    const creada = await Organizacion.create(comedor);

    const res = await request(app)
      .put(`${URL}/${creada._id}`)
      .set("Authorization", COORDINADOR)
      .send({ ...comedor, personasAsistidas: -3 });

    expect(res.status).toBe(400);
  });
});

describe("DELETE /api/organizaciones/:id", () => {
  it("el coordinador la borra (204)", async () => {
    const creada = await Organizacion.create(comedor);

    const res = await request(app).delete(`${URL}/${creada._id}`).set("Authorization", COORDINADOR);

    expect(res.status).toBe(204);
    expect(await Organizacion.findById(creada._id)).toBeNull();
  });

  it("NO se puede borrar si tiene entregas (409)", async () => {
    const creada = await Organizacion.create(comedor);
    await Entrega.create({ organizacion: creada._id, fecha: new Date(), items: [{ lote: new Types.ObjectId(), cantidad: 5 }] });

    const res = await request(app).delete(`${URL}/${creada._id}`).set("Authorization", COORDINADOR);

    expect(res.status).toBe(409);
    expect(res.body.error).toBe("No se puede borrar la organización porque tiene entregas registradas");
    expect(await Organizacion.findById(creada._id)).not.toBeNull();
  });

  it("responde 404 si no existe", async () => {
    const res = await request(app).delete(`${URL}/${new Types.ObjectId()}`).set("Authorization", COORDINADOR);

    expect(res.status).toBe(404);
  });
});
