// tests de integracion de /api/donaciones: registrar una donacion con sus lotes (en una transaccion) y verla
import { afterEach, describe, expect, it, vi } from "vitest";
import request from "supertest";
import { Types } from "mongoose";
import { app } from "../app.js";
import { Donacion } from "../models/donacion.model.js";
import { Donante } from "../models/donante.model.js";
import { Lote } from "../models/lote.model.js";
import { Producto } from "../models/producto.model.js";
import { COORDINADOR, VOLUNTARIO } from "../test/tokens.js";

const URL = "/api/donaciones";

// el catalogo q necesita una donacion: un donante y productos de las 3 unidades
async function prepararCatalogo() {
  const donante = await Donante.create({ nombre: "Almacén Don Pedro", tipo: "EMPRESA" });
  const arroz = await Producto.create({ nombre: "Arroz", categoria: "ALMACEN", unidadMedida: "KG" });
  const leche = await Producto.create({ nombre: "Leche", categoria: "LACTEOS", unidadMedida: "LITRO" });
  const jabon = await Producto.create({ nombre: "Jabón en pan", categoria: "HIGIENE_Y_LIMPIEZA", unidadMedida: "UNIDAD" });
  return { donante, arroz, leche, jabon };
}

// una donacion valida de 2 lotes
async function donacionValida() {
  const { donante, arroz, leche, jabon } = await prepararCatalogo();
  return {
    catalogo: { donante, arroz, leche, jabon },
    datos: {
      donante: donante._id.toString(),
      fechaIngreso: "2026-11-20",
      lotes: [
        { producto: arroz._id.toString(), cantidad: 12.5, fechaVencimiento: "2027-06-30" },
        { producto: leche._id.toString(), cantidad: 20, fechaVencimiento: "2027-01-15" },
      ],
    },
  };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("POST /api/donaciones", () => {
  it("sin token responde 401", async () => {
    expect((await request(app).post(URL)).status).toBe(401);
  });

  it("un voluntario registra una donacion con sus lotes: 201 con el donante y los productos", async () => {
    const { datos } = await donacionValida();

    const res = await request(app).post(URL).set("Authorization", VOLUNTARIO).send(datos);

    expect(res.status).toBe(201);
    expect(res.body.donacion.donante).toMatchObject({ nombre: "Almacén Don Pedro", tipo: "EMPRESA" });
    expect(res.body.donacion.fechaIngreso).toBe("2026-11-20T00:00:00.000Z");
    expect(res.body.donacion.lotes).toHaveLength(2);
    expect(res.body.donacion.lotes[0]).toMatchObject({
      producto: { nombre: "Leche", unidadMedida: "LITRO" },
      cantidad: 20,
      cantidadDisponible: 20,
      fechaVencimiento: "2027-01-15T00:00:00.000Z",
    });
    expect(await Donacion.countDocuments()).toBe(1);
    expect(await Lote.countDocuments({ donacion: res.body.donacion._id })).toBe(2);
  });

  it("lo disponible de cada lote arranca igual a lo donado (aunque el cliente mande otra cosa)", async () => {
    const { datos } = await donacionValida();
    datos.lotes[0] = { ...datos.lotes[0]!, cantidadDisponible: 999 } as (typeof datos.lotes)[number];

    const res = await request(app).post(URL).set("Authorization", VOLUNTARIO).send(datos);

    const arroz = res.body.donacion.lotes.find((l: { producto: { nombre: string } }) => l.producto.nombre === "Arroz");
    expect(arroz.cantidadDisponible).toBe(12.5);
  });

  it("si no manda fecha de ingreso, usa el dia de hoy en Argentina", async () => {
    const { datos } = await donacionValida();
    const { fechaIngreso: _sinFecha, ...sinFecha } = datos;
    // el "hoy" de Argentina, armado igual q lo vería una persona aca
    const hoy = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Argentina/Buenos_Aires" }).format(new Date());

    const res = await request(app).post(URL).set("Authorization", VOLUNTARIO).send(sinFecha);

    expect(res.status).toBe(201);
    expect(res.body.donacion.fechaIngreso).toBe(`${hoy}T00:00:00.000Z`);
  });

  it.each([
    [{ lotes: undefined }, "La donación tiene que tener al menos un lote"],
    [{ lotes: [] }, "La donación tiene que tener al menos un lote"],
  ])("sin lotes responde 400: %o", async (cambio, mensaje) => {
    const { datos } = await donacionValida();

    const res = await request(app)
      .post(URL)
      .set("Authorization", VOLUNTARIO)
      .send({ ...datos, ...cambio });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe(mensaje);
  });

  it("valida cada lote y dice CUAL esta mal (todos los errores juntos)", async () => {
    const { datos, catalogo } = await donacionValida();

    const res = await request(app)
      .post(URL)
      .set("Authorization", VOLUNTARIO)
      .send({
        ...datos,
        lotes: [
          { producto: catalogo.arroz._id.toString(), cantidad: 0, fechaVencimiento: "2027-06-30" },
          { producto: catalogo.leche._id.toString(), cantidad: 5 },
          { producto: catalogo.jabon._id.toString(), cantidad: 2.5, fechaVencimiento: "2027-06-30" },
          { producto: new Types.ObjectId().toString(), cantidad: 3, fechaVencimiento: "2027-06-30" },
          { producto: catalogo.arroz._id.toString(), cantidad: 3, fechaVencimiento: "2026-11-19" },
        ],
      });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe("Los datos enviados no son válidos");
    expect(res.body.detalles).toEqual([
      "Lote 1: La cantidad tiene que ser mayor a 0",
      "Lote 2: La fecha de vencimiento es obligatoria",
      "Lote 3: Jabón en pan se cuenta por unidades, la cantidad tiene que ser un número entero",
      "Lote 4: No existe el producto elegido",
      "Lote 5: La fecha de vencimiento no puede ser anterior a la fecha de ingreso",
    ]);
    // nada se guardo
    expect(await Donacion.countDocuments()).toBe(0);
    expect(await Lote.countDocuments()).toBe(0);
  });

  it("un lote q vence el mismo dia del ingreso es valido", async () => {
    const { datos } = await donacionValida();
    datos.lotes[0]!.fechaVencimiento = "2026-11-20";

    const res = await request(app).post(URL).set("Authorization", VOLUNTARIO).send(datos);

    expect(res.status).toBe(201);
  });

  it.each([
    [{ donante: new Types.ObjectId().toString() }, "No existe el donante elegido"],
    [{ donante: undefined }, "El donante es obligatorio"],
    [{ donante: "cualquier-cosa" }, 'El valor de "donante" no es válido'],
    [{ fechaIngreso: "2099-01-01" }, "La fecha de ingreso no puede ser futura"],
  ])("valida la donacion: %o", async (cambio, detalle) => {
    const { datos } = await donacionValida();

    const res = await request(app)
      .post(URL)
      .set("Authorization", VOLUNTARIO)
      .send({ ...datos, ...cambio });

    expect(res.status).toBe(400);
    expect(res.body.detalles).toContain(detalle);
  });

  // EL test de la transaccion: si falla guardar los lotes DESPUES de guardar la donacion,
  // la donacion tambien se deshace (no queda una donacion "a medias", sin lotes)
  it("si falla al guardar los lotes, no queda guardada la donacion (transaccion)", async () => {
    const { datos } = await donacionValida();
    vi.spyOn(Lote, "insertMany").mockRejectedValueOnce(new Error("se cortó la conexión"));

    const res = await request(app).post(URL).set("Authorization", VOLUNTARIO).send(datos);

    expect(res.status).toBe(500);
    expect(await Donacion.countDocuments()).toBe(0);
    expect(await Lote.countDocuments()).toBe(0);
  });
});

describe("GET /api/donaciones/:id", () => {
  it("devuelve la donacion con el donante y sus lotes, los q vencen antes primero", async () => {
    const { datos } = await donacionValida();
    const creada = await request(app).post(URL).set("Authorization", COORDINADOR).send(datos);

    const res = await request(app).get(`${URL}/${creada.body.donacion._id}`).set("Authorization", VOLUNTARIO);

    expect(res.status).toBe(200);
    expect(res.body.donacion.donante.nombre).toBe("Almacén Don Pedro");
    expect(res.body.donacion.lotes.map((l: { producto: { nombre: string } }) => l.producto.nombre)).toEqual([
      "Leche",
      "Arroz",
    ]);
  });

  it("responde 404 si no existe", async () => {
    const res = await request(app).get(`${URL}/${new Types.ObjectId()}`).set("Authorization", VOLUNTARIO);

    expect(res.status).toBe(404);
    expect(res.body.error).toBe("No existe la donación");
  });
});

describe("GET /api/donaciones (listado)", () => {
  // carga directo con los modelos (mas rapido q por la api): 3 donaciones de 2 donantes
  async function cargarDonaciones() {
    const { donante, arroz, leche } = await prepararCatalogo();
    const otro = await Donante.create({ nombre: "María Fernández", tipo: "PARTICULAR" });
    const crear = async (de: typeof donante, fechaIngreso: string, vencimientos: string[]) => {
      const donacion = await Donacion.create({ donante: de._id, fechaIngreso });
      await Lote.insertMany(
        vencimientos.map((fechaVencimiento, i) => ({
          donacion: donacion._id,
          producto: i % 2 ? leche._id : arroz._id,
          cantidad: 5,
          cantidadDisponible: 5,
          fechaVencimiento,
        })),
      );
      return donacion;
    };
    const vieja = await crear(donante, "2026-10-05", ["2027-03-01"]);
    const media = await crear(otro, "2026-11-01", ["2027-05-10", "2027-01-20", "2027-02-02"]);
    const nueva = await crear(donante, "2026-11-28", ["2027-08-01", "2026-12-15"]);
    return { donante, otro, vieja, media, nueva };
  }

  it("lista paginado, la mas reciente primero, con el donante y un resumen de los lotes", async () => {
    const { nueva } = await cargarDonaciones();

    const res = await request(app).get(`${URL}?limite=2`).set("Authorization", VOLUNTARIO);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ total: 3, pagina: 1, limite: 2 });
    expect(res.body.donaciones.map((d: { fechaIngreso: string }) => d.fechaIngreso.slice(0, 10))).toEqual([
      "2026-11-28",
      "2026-11-01",
    ]);
    // el resumen: cuantos lotes y el vencimiento mas proximo (NO la lista entera de lotes)
    expect(res.body.donaciones[0]).toMatchObject({
      _id: nueva._id.toString(),
      donante: { nombre: "Almacén Don Pedro", tipo: "EMPRESA" },
      cantidadLotes: 2,
      proximoVencimiento: "2026-12-15T00:00:00.000Z",
    });
    expect(res.body.donaciones[0].lotes).toBeUndefined();
  });

  it("la pagina 2 trae lo q sigue", async () => {
    await cargarDonaciones();

    const res = await request(app).get(`${URL}?limite=2&pagina=2`).set("Authorization", VOLUNTARIO);

    expect(res.body.donaciones).toHaveLength(1);
    expect(res.body.donaciones[0].fechaIngreso).toBe("2026-10-05T00:00:00.000Z");
  });

  it("filtra por donante", async () => {
    const { otro, media } = await cargarDonaciones();

    const res = await request(app).get(`${URL}?donante=${otro._id}`).set("Authorization", VOLUNTARIO);

    expect(res.body.total).toBe(1);
    expect(res.body.donaciones[0]._id).toBe(media._id.toString());
    expect(res.body.donaciones[0].cantidadLotes).toBe(3);
  });

  it("filtra por rango de fechas de ingreso, con los dos extremos incluidos", async () => {
    await cargarDonaciones();

    const res = await request(app).get(`${URL}?desde=2026-11-01&hasta=2026-11-28`).set("Authorization", VOLUNTARIO);

    expect(res.body.total).toBe(2);
    expect(res.body.donaciones.map((d: { fechaIngreso: string }) => d.fechaIngreso.slice(0, 10))).toEqual([
      "2026-11-28",
      "2026-11-01",
    ]);
  });

  it("acepta solo desde o solo hasta", async () => {
    await cargarDonaciones();

    const desde = await request(app).get(`${URL}?desde=2026-11-02`).set("Authorization", VOLUNTARIO);
    const hasta = await request(app).get(`${URL}?hasta=2026-11-01`).set("Authorization", VOLUNTARIO);

    expect(desde.body.total).toBe(1);
    expect(hasta.body.total).toBe(2);
  });

  it.each([
    ["donante=cualquier-cosa", "El donante elegido no es válido"],
    ["desde=05/11/2026", "La fecha desde no es válida (usá el formato AAAA-MM-DD)"],
    ["hasta=2026-02-30", "La fecha hasta no es válida (usá el formato AAAA-MM-DD)"],
    ["desde=2026-12-01&hasta=2026-11-01", "La fecha desde no puede ser posterior a la fecha hasta"],
  ])("con %s responde 400", async (query, mensaje) => {
    const res = await request(app).get(`${URL}?${query}`).set("Authorization", VOLUNTARIO);

    expect(res.status).toBe(400);
    expect(res.body.error).toBe(mensaje);
  });

  it("sin donaciones devuelve la lista vacia", async () => {
    const res = await request(app).get(URL).set("Authorization", VOLUNTARIO);

    expect(res.body).toEqual({ donaciones: [], total: 0, pagina: 1, limite: 10 });
  });
});
