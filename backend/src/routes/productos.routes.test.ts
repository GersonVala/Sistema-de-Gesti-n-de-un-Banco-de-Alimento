// tests de integracion de /api/productos: le pego a la app real con supertest contra la base en memoria
import { beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import { Types } from "mongoose";
import { app } from "../app.js";
import { CATEGORIA_PRODUCTO, Producto, UNIDAD_MEDIDA } from "../models/producto.model.js";
import { Lote } from "../models/lote.model.js";
import { COORDINADOR, VOLUNTARIO } from "../test/tokens.js";

const URL = "/api/productos";
const arroz = { nombre: "Arroz", categoria: CATEGORIA_PRODUCTO.ALMACEN, unidadMedida: UNIDAD_MEDIDA.KG };
const leche = { nombre: "Leche", categoria: CATEGORIA_PRODUCTO.LACTEOS, unidadMedida: UNIDAD_MEDIDA.LITRO };

// init espera a q mongo cree el indice unico del nombre (sin esto el test del duplicado no lo detecta)
beforeAll(async () => {
  await Producto.init();
});

describe("permisos", () => {
  it.each([
    ["get", URL],
    ["post", URL],
    ["put", `${URL}/${new Types.ObjectId()}`],
    ["delete", `${URL}/${new Types.ObjectId()}`],
  ] as const)("%s %s sin token responde 401", async (metodo, url) => {
    expect((await request(app)[metodo](url)).status).toBe(401);
  });

  it("el voluntario ve el listado pero NO crea, edita ni borra (403)", async () => {
    const creado = await Producto.create(arroz);

    const ver = await request(app).get(URL).set("Authorization", VOLUNTARIO);
    const crear = await request(app).post(URL).set("Authorization", VOLUNTARIO).send(leche);
    const editar = await request(app).put(`${URL}/${creado._id}`).set("Authorization", VOLUNTARIO).send(arroz);
    const borrar = await request(app).delete(`${URL}/${creado._id}`).set("Authorization", VOLUNTARIO);

    expect([ver.status, crear.status, editar.status, borrar.status]).toEqual([200, 403, 403, 403]);
  });
});

describe("GET /api/productos", () => {
  it("devuelve una pagina ordenada por nombre con el total", async () => {
    await Producto.insertMany([leche, arroz, { ...arroz, nombre: "Azúcar" }]);

    const res = await request(app).get(`${URL}?limite=2`).set("Authorization", VOLUNTARIO);

    expect(res.body).toMatchObject({ total: 3, pagina: 1, limite: 2 });
    expect(res.body.productos.map((p: { nombre: string }) => p.nombre)).toEqual(["Arroz", "Azúcar"]);
  });

  it("filtra por categoria y busca por nombre", async () => {
    await Producto.insertMany([arroz, leche, { ...leche, nombre: "Yogur" }]);

    const porCategoria = await request(app).get(`${URL}?categoria=LACTEOS`).set("Authorization", VOLUNTARIO);
    const combinado = await request(app).get(`${URL}?categoria=LACTEOS&busqueda=yo`).set("Authorization", VOLUNTARIO);

    expect(porCategoria.body.total).toBe(2);
    expect(combinado.body.productos.map((p: { nombre: string }) => p.nombre)).toEqual(["Yogur"]);
  });

  it("con una categoria q no existe responde 400", async () => {
    const res = await request(app).get(`${URL}?categoria=JUGUETES`).set("Authorization", VOLUNTARIO);

    expect(res.status).toBe(400);
    expect(res.body.error).toBe("La categoría JUGUETES no existe");
  });
});

describe("GET /api/productos/:id", () => {
  it("devuelve el producto o 404 si no existe", async () => {
    const creado = await Producto.create(arroz);

    const existe = await request(app).get(`${URL}/${creado._id}`).set("Authorization", VOLUNTARIO);
    const noExiste = await request(app).get(`${URL}/${new Types.ObjectId()}`).set("Authorization", VOLUNTARIO);

    expect(existe.body.producto).toMatchObject(arroz);
    expect(noExiste.status).toBe(404);
    expect(noExiste.body.error).toBe("No existe el producto");
  });
});

describe("POST /api/productos", () => {
  it("el coordinador lo crea (201)", async () => {
    const res = await request(app).post(URL).set("Authorization", COORDINADOR).send(arroz);

    expect(res.status).toBe(201);
    expect(res.body.producto).toMatchObject(arroz);
  });

  it.each(["Arroz", "arroz", "ARROZ", " Arroz "])(
    "no deja repetir el nombre aunque cambien mayusculas o espacios: '%s' -> 409",
    async (nombre) => {
      await request(app).post(URL).set("Authorization", COORDINADOR).send(arroz);

      const res = await request(app).post(URL).set("Authorization", COORDINADOR).send({ ...arroz, nombre });

      expect(res.status).toBe(409);
      expect(res.body.error).toBe("Ya existe un registro con ese nombre");
    },
  );

  it("tampoco deja repetirlo con o sin tilde (azucar = Azúcar)", async () => {
    await request(app).post(URL).set("Authorization", COORDINADOR).send({ ...arroz, nombre: "Azúcar" });

    const res = await request(app).post(URL).set("Authorization", COORDINADOR).send({ ...arroz, nombre: "azucar" });

    expect(res.status).toBe(409);
  });

  it("ignora los campos q no son del producto", async () => {
    const res = await request(app).post(URL).set("Authorization", COORDINADOR).send({ ...arroz, precio: 100 });

    expect((await Producto.findById(res.body.producto._id).orFail()).get("precio")).toBeUndefined();
  });

  it.each([
    [{ ...arroz, nombre: "" }, "El nombre es obligatorio"],
    [{ ...arroz, categoria: undefined }, "La categoría es obligatoria"],
    [{ ...arroz, categoria: "JUGUETES" }, "La categoría JUGUETES no existe"],
    [{ ...arroz, unidadMedida: undefined }, "La unidad de medida es obligatoria"],
    [{ ...arroz, unidadMedida: "kilos" }, "La unidad de medida kilos no existe"],
  ])("con datos invalidos responde 400: %o", async (datos, detalle) => {
    const res = await request(app).post(URL).set("Authorization", COORDINADOR).send(datos);

    expect(res.status).toBe(400);
    expect(res.body.detalles).toContain(detalle);
  });
});

describe("PUT /api/productos/:id", () => {
  it("el coordinador lo edita", async () => {
    const creado = await Producto.create(arroz);

    const res = await request(app)
      .put(`${URL}/${creado._id}`)
      .set("Authorization", COORDINADOR)
      .send({ ...arroz, nombre: "Arroz largo fino" });

    expect(res.status).toBe(200);
    expect((await Producto.findById(creado._id).orFail()).nombre).toBe("Arroz largo fino");
  });

  it("no deja ponerle el nombre de otro producto (409)", async () => {
    await Producto.create(leche);
    const creado = await Producto.create(arroz);

    const res = await request(app)
      .put(`${URL}/${creado._id}`)
      .set("Authorization", COORDINADOR)
      .send({ ...arroz, nombre: "leche" });

    expect(res.status).toBe(409);
  });
});

describe("DELETE /api/productos/:id", () => {
  it("el coordinador lo borra (204)", async () => {
    const creado = await Producto.create(arroz);

    const res = await request(app).delete(`${URL}/${creado._id}`).set("Authorization", COORDINADOR);

    expect(res.status).toBe(204);
    expect(await Producto.findById(creado._id)).toBeNull();
  });

  it("NO se puede borrar si hay lotes de ese producto (409)", async () => {
    const creado = await Producto.create(arroz);
    await Lote.create({
      donacion: new Types.ObjectId(),
      producto: creado._id,
      cantidad: 10,
      cantidadDisponible: 10,
      fechaVencimiento: new Date("2027-12-31"),
    });

    const res = await request(app).delete(`${URL}/${creado._id}`).set("Authorization", COORDINADOR);

    expect(res.status).toBe(409);
    expect(res.body.error).toBe("No se puede borrar el producto porque tiene lotes registrados");
  });
});
