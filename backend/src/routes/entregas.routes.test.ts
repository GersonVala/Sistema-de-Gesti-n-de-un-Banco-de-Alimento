// tests de /api/entregas: armar una entrega descontando stock de los lotes (FEFO, en una transaccion)
// las fechas son relativas a hoy (en Argentina) asi los tests andan cualquier dia
import { afterEach, describe, expect, it, vi } from "vitest";
import request from "supertest";
import { Types } from "mongoose";
import { app } from "../app.js";
import { Entrega } from "../models/entrega.model.js";
import { Lote } from "../models/lote.model.js";
import { Organizacion } from "../models/organizacion.model.js";
import { Producto } from "../models/producto.model.js";
import { hoyEnArgentina } from "../utils/fechas.js";
import { COORDINADOR, VOLUNTARIO } from "../test/tokens.js";

const URL = "/api/entregas";
const UN_DIA = 24 * 60 * 60 * 1000;
const dia = (n: number) => new Date(hoyEnArgentina().getTime() + n * UN_DIA);
// en el formato q manda el front (AAAA-MM-DD)
const diaApi = (n: number) => dia(n).toISOString().slice(0, 10);

async function preparar() {
  const comedor = await Organizacion.create({ nombre: "Comedor Los Pibes", direccion: "Av. Rivadavia 8450", personasAsistidas: 120 });
  const arroz = await Producto.create({ nombre: "Arroz", categoria: "ALMACEN", unidadMedida: "KG" });
  const leche = await Producto.create({ nombre: "Leche", categoria: "LACTEOS", unidadMedida: "LITRO" });
  const jabon = await Producto.create({ nombre: "Jabón en pan", categoria: "HIGIENE_Y_LIMPIEZA", unidadMedida: "UNIDAD" });
  const lote = (producto: typeof arroz, cantidadDisponible: number, vence: number) =>
    Lote.create({ donacion: new Types.ObjectId(), producto: producto._id, cantidad: cantidadDisponible, cantidadDisponible, fechaVencimiento: dia(vence) });
  const lotes = {
    arrozA: await lote(arroz, 5, 10),
    arrozB: await lote(arroz, 4, 3),
    arrozVencido: await lote(arroz, 10, -1),
    arrozD: await lote(arroz, 20, 30),
    leche: await lote(leche, 6, 2),
  };
  return { comedor, arroz, leche, jabon, lotes };
}

// lo q queda disponible en un lote
const disponible = async (id: Types.ObjectId) => (await Lote.findById(id))!.cantidadDisponible;

afterEach(() => {
  vi.restoreAllMocks();
});

describe("POST /api/entregas", () => {
  it("sin token 401 y el voluntario 403 (las arma el coordinador)", async () => {
    expect((await request(app).post(URL)).status).toBe(401);
    expect((await request(app).post(URL).set("Authorization", VOLUNTARIO).send({})).status).toBe(403);
  });

  it("saca primero del lote q vence antes (FEFO) y nunca de uno vencido", async () => {
    const { comedor, arroz, lotes } = await preparar();

    const res = await request(app)
      .post(URL)
      .set("Authorization", COORDINADOR)
      .send({ organizacion: comedor._id, items: [{ producto: arroz._id, cantidad: 7 }] });

    expect(res.status).toBe(201);
    expect(res.body.entrega).toMatchObject({
      organizacion: { nombre: "Comedor Los Pibes" },
      estado: "PENDIENTE",
      fecha: dia(0).toISOString(),
    });
    // 4 del lote q vence en 3 dias + 3 del q vence en 10
    expect(res.body.entrega.items.map((i: { lote: { _id: string }; cantidad: number }) => [i.lote._id, i.cantidad])).toEqual([
      [lotes.arrozB._id.toString(), 4],
      [lotes.arrozA._id.toString(), 3],
    ]);
    expect(res.body.entrega.items[0].lote.producto).toMatchObject({ nombre: "Arroz", unidadMedida: "KG" });
    expect(await disponible(lotes.arrozB._id)).toBe(0);
    expect(await disponible(lotes.arrozA._id)).toBe(2);
    expect(await disponible(lotes.arrozVencido._id)).toBe(10);
    expect(await disponible(lotes.arrozD._id)).toBe(20);
  });

  it("acepta varios productos y decimales en lo q se cuenta por kilo o litro", async () => {
    const { comedor, arroz, leche, lotes } = await preparar();

    const res = await request(app)
      .post(URL)
      .set("Authorization", COORDINADOR)
      .send({ organizacion: comedor._id, items: [{ producto: arroz._id, cantidad: 2.5 }, { producto: leche._id, cantidad: 6 }] });

    expect(res.status).toBe(201);
    expect(await disponible(lotes.arrozB._id)).toBe(1.5);
    expect(await disponible(lotes.leche._id)).toBe(0);
  });

  it("con una fecha futura no usa lotes q para ese dia ya van a estar vencidos", async () => {
    const { comedor, arroz, lotes } = await preparar();

    const res = await request(app)
      .post(URL)
      .set("Authorization", COORDINADOR)
      .send({ organizacion: comedor._id, fecha: diaApi(5), items: [{ producto: arroz._id, cantidad: 7 }] });

    expect(res.status).toBe(201);
    // el lote B vence en 3 dias: para el dia 5 ya no sirve
    expect(await disponible(lotes.arrozB._id)).toBe(4);
    expect(await disponible(lotes.arrozA._id)).toBe(0);
    expect(await disponible(lotes.arrozD._id)).toBe(18);
  });

  it("si no alcanza el stock responde 409, dice cuanto hay de cada producto y NO descuenta nada", async () => {
    const { comedor, arroz, leche, lotes } = await preparar();

    const res = await request(app)
      .post(URL)
      .set("Authorization", COORDINADOR)
      .send({ organizacion: comedor._id, items: [{ producto: arroz._id, cantidad: 30 }, { producto: leche._id, cantidad: 6.5 }] });

    expect(res.status).toBe(409);
    expect(res.body).toEqual({
      error: "No alcanza el stock para armar la entrega",
      detalles: [
        "Arroz: hay 29 kg disponibles y se pidieron 30 kg",
        "Leche: hay 6 litros disponibles y se pidieron 6,5 litros",
      ],
    });
    expect(await disponible(lotes.arrozB._id)).toBe(4);
    expect(await disponible(lotes.arrozA._id)).toBe(5);
    expect(await Entrega.countDocuments()).toBe(0);
  });

  // una carrera de verdad: justo antes del primer descuento, "otra entrega" (por fuera de esta transaccion)
  // se lleva los 4 kg del lote B. el stock nunca puede quedar en negativo ni prometerse dos veces
  it("si otra entrega se lleva stock en el medio, se rearma con lo q queda y ningun lote queda en negativo", async () => {
    const { comedor, arroz, lotes } = await preparar();
    const original = Lote.updateOne.bind(Lote);
    let primera = true;
    vi.spyOn(Lote, "updateOne").mockImplementation((async (...args: Parameters<typeof Lote.updateOne>) => {
      if (primera) {
        primera = false;
        await Lote.collection.updateOne({ _id: lotes.arrozB._id }, { $inc: { cantidadDisponible: -4 } });
      }
      return original(...args);
    }) as unknown as typeof Lote.updateOne);

    const res = await request(app)
      .post(URL)
      .set("Authorization", COORDINADOR)
      .send({ organizacion: comedor._id, items: [{ producto: arroz._id, cantidad: 7 }] });

    expect(res.status).toBe(201);
    // B ya no tenia nada: los 7 salen de A (5) y D (2)
    expect(await disponible(lotes.arrozB._id)).toBe(0);
    expect(await disponible(lotes.arrozA._id)).toBe(0);
    expect(await disponible(lotes.arrozD._id)).toBe(18);
    expect(await Lote.countDocuments({ cantidadDisponible: { $lt: 0 } })).toBe(0);
  });

  it.each([[{ items: undefined }], [{ items: [] }]])("sin productos responde 400: %o", async (cambio) => {
    const { comedor } = await preparar();

    const res = await request(app)
      .post(URL)
      .set("Authorization", COORDINADOR)
      .send({ organizacion: comedor._id, ...cambio });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe("La entrega tiene que tener al menos un producto");
  });

  it("valida cada item y dice CUAL esta mal", async () => {
    const { comedor, arroz, jabon } = await preparar();

    const res = await request(app)
      .post(URL)
      .set("Authorization", COORDINADOR)
      .send({
        organizacion: comedor._id,
        items: [
          { cantidad: 3 },
          { producto: arroz._id, cantidad: 0 },
          { producto: jabon._id, cantidad: 2.5 },
          { producto: new Types.ObjectId(), cantidad: 1 },
          { producto: arroz._id, cantidad: 1 },
        ],
      });

    expect(res.status).toBe(400);
    expect(res.body.detalles).toEqual([
      "Producto 1: Elegí el producto",
      "Producto 2: La cantidad tiene que ser mayor a 0",
      "Producto 3: Jabón en pan se cuenta por unidades, la cantidad tiene que ser un número entero",
      "Producto 4: No existe el producto elegido",
      "Producto 5: Arroz ya está en el producto 2",
    ]);
  });

  it.each([
    [{ organizacion: undefined }, "La organización es obligatoria"],
    [{ organizacion: new Types.ObjectId().toString() }, "No existe la organización elegida"],
    [{ fecha: "2020-01-01" }, "La fecha de entrega no puede ser anterior a hoy"],
    [{ fecha: "mañana" }, 'El valor de "fecha" no es válido'],
  ])("valida la entrega: %o", async (cambio, detalle) => {
    const { comedor, arroz } = await preparar();

    const res = await request(app)
      .post(URL)
      .set("Authorization", COORDINADOR)
      .send({ organizacion: comedor._id, items: [{ producto: arroz._id, cantidad: 1 }], ...cambio });

    expect(res.status).toBe(400);
    expect(res.body.detalles).toContain(detalle);
  });
});

describe("GET /api/entregas/:id", () => {
  it("cualquiera la ve, con la organizacion y de q lote salio cada cantidad", async () => {
    const { comedor, arroz } = await preparar();
    const creada = await request(app)
      .post(URL)
      .set("Authorization", COORDINADOR)
      .send({ organizacion: comedor._id, items: [{ producto: arroz._id, cantidad: 1 }] });

    const res = await request(app).get(`${URL}/${creada.body.entrega._id}`).set("Authorization", VOLUNTARIO);

    expect(res.status).toBe(200);
    expect(res.body.entrega.organizacion.nombre).toBe("Comedor Los Pibes");
    expect(res.body.entrega.items[0]).toMatchObject({ cantidad: 1, lote: { producto: { nombre: "Arroz" } } });
  });

  it("responde 404 si no existe", async () => {
    const res = await request(app).get(`${URL}/${new Types.ObjectId()}`).set("Authorization", VOLUNTARIO);

    expect(res.status).toBe(404);
    expect(res.body.error).toBe("No existe la entrega");
  });
});

// arma una entrega por la api (asi pasa por toda la logica real) y devuelve su id
async function crearEntrega(organizacion: Types.ObjectId, items: { producto: Types.ObjectId; cantidad: number }[], fecha?: string) {
  const res = await request(app)
    .post(URL)
    .set("Authorization", COORDINADOR)
    .send({ organizacion, items, ...(fecha ? { fecha } : {}) });
  expect(res.status).toBe(201);
  return res.body.entrega._id as string;
}

describe("GET /api/entregas (listado)", () => {
  async function cargar() {
    const datos = await preparar();
    const merendero = await Organizacion.create({ nombre: "Merendero Rayito", direccion: "Ñandú 1320", personasAsistidas: 65 });
    const hoy = await crearEntrega(datos.comedor._id, [
      { producto: datos.arroz._id, cantidad: 1 },
      { producto: datos.leche._id, cantidad: 1 },
    ]);
    const enDos = await crearEntrega(merendero._id, [{ producto: datos.arroz._id, cantidad: 2 }], diaApi(2));
    const enCinco = await crearEntrega(datos.comedor._id, [{ producto: datos.arroz._id, cantidad: 9 }], diaApi(5));
    await Entrega.updateOne({ _id: enDos }, { estado: "ENTREGADA" });
    return { ...datos, merendero, hoy, enDos, enCinco };
  }

  it("lista paginado, la de fecha mas nueva primero, con la organizacion y cuantos productos lleva", async () => {
    const { hoy, enCinco } = await cargar();

    const res = await request(app).get(`${URL}?limite=2`).set("Authorization", VOLUNTARIO);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ total: 3, pagina: 1, limite: 2 });
    expect(res.body.entregas.map((e: { _id: string }) => e._id)[0]).toBe(enCinco);
    // la del arroz de 9 kg sale de 2 lotes, pero es 1 solo producto
    expect(res.body.entregas[0]).toMatchObject({
      organizacion: { nombre: "Comedor Los Pibes" },
      fecha: dia(5).toISOString(),
      estado: "PENDIENTE",
      cantidadProductos: 1,
    });
    expect(res.body.entregas[0].items).toBeUndefined();
    const pagina2 = await request(app).get(`${URL}?limite=2&pagina=2`).set("Authorization", VOLUNTARIO);
    expect(pagina2.body.entregas[0]).toMatchObject({ _id: hoy, cantidadProductos: 2 });
  });

  it("filtra por organizacion, por estado y por fechas", async () => {
    const { merendero, enDos, enCinco } = await cargar();

    const porOrganizacion = await request(app).get(`${URL}?organizacion=${merendero._id}`).set("Authorization", VOLUNTARIO);
    const porEstado = await request(app).get(`${URL}?estado=ENTREGADA`).set("Authorization", VOLUNTARIO);
    const porFechas = await request(app).get(`${URL}?desde=${diaApi(1)}&hasta=${diaApi(5)}`).set("Authorization", VOLUNTARIO);

    expect(porOrganizacion.body.entregas.map((e: { _id: string }) => e._id)).toEqual([enDos]);
    expect(porEstado.body.entregas.map((e: { _id: string }) => e._id)).toEqual([enDos]);
    expect(porFechas.body.entregas.map((e: { _id: string }) => e._id)).toEqual([enCinco, enDos]);
  });

  it.each([
    ["organizacion=cualquiera", "La organización elegida no es válida"],
    ["estado=PERDIDA", "El estado PERDIDA no existe"],
    ["desde=ayer", "La fecha desde no es válida (usá el formato AAAA-MM-DD)"],
  ])("con %s responde 400", async (query, mensaje) => {
    const res = await request(app).get(`${URL}?${query}`).set("Authorization", VOLUNTARIO);

    expect(res.status).toBe(400);
    expect(res.body.error).toBe(mensaje);
  });
});

describe("PATCH /api/entregas/:id/estado", () => {
  const cambiar = (id: string, estado: unknown, como = COORDINADOR) =>
    request(app).patch(`${URL}/${id}/estado`).set("Authorization", como).send({ estado });

  it("solo el coordinador cambia el estado", async () => {
    const { comedor, arroz } = await preparar();
    const id = await crearEntrega(comedor._id, [{ producto: arroz._id, cantidad: 1 }]);

    expect((await cambiar(id, "ENTREGADA", VOLUNTARIO)).status).toBe(403);
  });

  it("marcarla como entregada no toca el stock (ya se habia reservado al crearla)", async () => {
    const { comedor, arroz, lotes } = await preparar();
    const id = await crearEntrega(comedor._id, [{ producto: arroz._id, cantidad: 7 }]);

    const res = await cambiar(id, "ENTREGADA");

    expect(res.status).toBe(200);
    expect(res.body.entrega.estado).toBe("ENTREGADA");
    expect(await disponible(lotes.arrozB._id)).toBe(0);
    expect(await disponible(lotes.arrozA._id)).toBe(2);
  });

  it("cancelarla le devuelve a cada lote lo q se le habia sacado", async () => {
    const { comedor, arroz, leche, lotes } = await preparar();
    const id = await crearEntrega(comedor._id, [
      { producto: arroz._id, cantidad: 7 },
      { producto: leche._id, cantidad: 2.5 },
    ]);

    const res = await cambiar(id, "CANCELADA");

    expect(res.status).toBe(200);
    expect(res.body.entrega.estado).toBe("CANCELADA");
    expect(await disponible(lotes.arrozB._id)).toBe(4);
    expect(await disponible(lotes.arrozA._id)).toBe(5);
    expect(await disponible(lotes.leche._id)).toBe(6);
  });

  it.each(["ENTREGADA", "CANCELADA"])("una entrega %s ya no se puede cambiar (409)", async (final) => {
    const { comedor, arroz, lotes } = await preparar();
    const id = await crearEntrega(comedor._id, [{ producto: arroz._id, cantidad: 4 }]);
    await cambiar(id, final);

    const res = await cambiar(id, "CANCELADA");

    expect(res.status).toBe(409);
    expect(res.body.error).toBe(`La entrega ya está ${final.toLowerCase()} y no se puede cambiar`);
    // si ya estaba cancelada, cancelar de nuevo NO devuelve el stock dos veces
    expect(await disponible(lotes.arrozB._id)).toBe(final === "CANCELADA" ? 4 : 0);
  });

  // una carrera de verdad: mientras se cancela, otro coordinador la cancela primero (por fuera de esta transaccion)
  it("si dos la cancelan al mismo tiempo, el stock vuelve una sola vez", async () => {
    const { comedor, arroz, lotes } = await preparar();
    const id = await crearEntrega(comedor._id, [{ producto: arroz._id, cantidad: 4 }]);
    const original = Lote.updateOne.bind(Lote);
    let primera = true;
    vi.spyOn(Lote, "updateOne").mockImplementation((async (...args: Parameters<typeof Lote.updateOne>) => {
      if (primera) {
        primera = false;
        // el "otro coordinador": cancela y devuelve el stock
        await Entrega.collection.updateOne({ _id: new Types.ObjectId(id) }, { $set: { estado: "CANCELADA" } });
        await Lote.collection.updateOne({ _id: lotes.arrozB._id }, { $inc: { cantidadDisponible: 4 } });
      }
      return original(...args);
    }) as unknown as typeof Lote.updateOne);

    const res = await cambiar(id, "CANCELADA");

    expect(res.status).toBe(409);
    expect(await disponible(lotes.arrozB._id)).toBe(4);
  });

  it.each([["PENDIENTE"], ["PERDIDA"], [undefined]])("con estado %s responde 400", async (estado) => {
    const { comedor, arroz } = await preparar();
    const id = await crearEntrega(comedor._id, [{ producto: arroz._id, cantidad: 1 }]);

    const res = await cambiar(id, estado);

    expect(res.status).toBe(400);
    expect(res.body.error).toBe("El estado nuevo tiene que ser ENTREGADA o CANCELADA");
  });

  it("responde 404 si la entrega no existe", async () => {
    const res = await cambiar(new Types.ObjectId().toString(), "ENTREGADA");

    expect(res.status).toBe(404);
  });
});
