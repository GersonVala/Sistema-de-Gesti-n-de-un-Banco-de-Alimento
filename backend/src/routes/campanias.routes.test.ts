// tests de /api/campanias: el coordinador las maneja todas, el voluntario SOLO ve en las que esta asignado
// el estado (proxima, en curso, finalizada) no se guarda: se calcula con las fechas
import { describe, expect, it } from "vitest";
import request from "supertest";
import { Types } from "mongoose";
import { app } from "../app.js";
import { Campania } from "../models/campania.model.js";
import { ROL, Usuario } from "../models/usuario.model.js";
import { hoyEnArgentina } from "../utils/fechas.js";
import { COORDINADOR, VOLUNTARIO, tokenDe } from "../test/tokens.js";

const URL = "/api/campanias";
const UN_DIA = 24 * 60 * 60 * 1000;
// una fecha de calendario a n dias de hoy (negativo = ya paso)
const dia = (n: number) => new Date(hoyEnArgentina().getTime() + n * UN_DIA);
const diaApi = (n: number) => dia(n).toISOString().slice(0, 10);

async function crearUsuarios() {
  const [ana, beto, coordi] = await Usuario.create([
    { nombre: "Ana Sosa", email: "ana@mail.com", password: "secreta123", rol: ROL.VOLUNTARIO },
    { nombre: "Beto Díaz", email: "beto@mail.com", password: "secreta123", rol: ROL.VOLUNTARIO },
    { nombre: "Coordi", email: "coordi@mail.com", password: "secreta123", rol: ROL.COORDINADOR },
  ]);
  return { ana: ana!, beto: beto!, coordi: coordi! };
}

const datos = (cambios: Record<string, unknown> = {}) => ({
  nombre: "Colecta en el club",
  descripcion: "Alimentos no perecederos",
  lugar: "Club Atlético Villa Sur",
  fechaInicio: diaApi(3),
  fechaFin: diaApi(5),
  voluntarios: [],
  ...cambios,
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

  it.each([
    ["post", URL],
    ["put", `${URL}/${new Types.ObjectId()}`],
    ["delete", `${URL}/${new Types.ObjectId()}`],
  ] as const)("el voluntario no puede hacer %s %s (403)", async (metodo, url) => {
    expect((await request(app)[metodo](url).set("Authorization", VOLUNTARIO).send(datos())).status).toBe(403);
  });

  it("el voluntario SOLO ve las campañas en las que esta asignado; el coordinador ve todas", async () => {
    const { ana, beto } = await crearUsuarios();
    await Campania.create([
      { ...datos({ nombre: "De Ana" }), voluntarios: [ana._id] },
      { ...datos({ nombre: "De los dos" }), voluntarios: [ana._id, beto._id] },
      { ...datos({ nombre: "De Beto" }), voluntarios: [beto._id] },
    ]);

    const deAna = await request(app).get(URL).set("Authorization", tokenDe(ana));
    const todas = await request(app).get(URL).set("Authorization", COORDINADOR);

    expect(deAna.body.total).toBe(2);
    expect(deAna.body.campanias.map((c: { nombre: string }) => c.nombre).sort()).toEqual(["De Ana", "De los dos"]);
    expect(todas.body.total).toBe(3);
  });

  it("si el voluntario pide una campaña ajena por id responde 404 (ni se entera de que existe)", async () => {
    const { ana, beto } = await crearUsuarios();
    const ajena = await Campania.create({ ...datos(), voluntarios: [beto._id] });
    const propia = await Campania.create({ ...datos(), voluntarios: [ana._id] });

    expect((await request(app).get(`${URL}/${ajena._id}`).set("Authorization", tokenDe(ana))).status).toBe(404);
    expect((await request(app).get(`${URL}/${propia._id}`).set("Authorization", tokenDe(ana))).status).toBe(200);
  });
});

describe("POST /api/campanias", () => {
  it("crea la campaña y devuelve los voluntarios con nombre y email (nunca la contraseña)", async () => {
    const { ana } = await crearUsuarios();

    const res = await request(app).post(URL).set("Authorization", COORDINADOR).send(datos({ voluntarios: [ana._id] }));

    expect(res.status).toBe(201);
    expect(res.body.campania).toMatchObject({
      nombre: "Colecta en el club",
      lugar: "Club Atlético Villa Sur",
      fechaInicio: dia(3).toISOString(),
      fechaFin: dia(5).toISOString(),
      voluntarios: [{ _id: ana._id.toString(), nombre: "Ana Sosa", email: "ana@mail.com" }],
    });
    expect(res.body.campania.voluntarios[0].password).toBeUndefined();
  });

  it("un voluntario repetido se guarda una sola vez", async () => {
    const { ana } = await crearUsuarios();

    const res = await request(app)
      .post(URL)
      .set("Authorization", COORDINADOR)
      .send(datos({ voluntarios: [ana._id, ana._id] }));

    expect(res.body.campania.voluntarios).toHaveLength(1);
  });

  it("la fecha de fin no puede ser anterior a la de inicio (el mismo dia si)", async () => {
    const mal = await request(app).post(URL).set("Authorization", COORDINADOR).send(datos({ fechaFin: diaApi(2) }));
    const unDia = await request(app).post(URL).set("Authorization", COORDINADOR).send(datos({ fechaFin: diaApi(3) }));

    expect(mal.status).toBe(400);
    expect(mal.body.detalles).toEqual(["La fecha de fin no puede ser anterior a la de inicio"]);
    expect(unDia.status).toBe(201);
  });

  it("sin los obligatorios responde 400 con todos los mensajes", async () => {
    const res = await request(app).post(URL).set("Authorization", COORDINADOR).send({});

    expect(res.status).toBe(400);
    expect(res.body.detalles).toEqual(
      expect.arrayContaining([
        "El nombre es obligatorio",
        "El lugar es obligatorio",
        "La fecha de inicio es obligatoria",
        "La fecha de fin es obligatoria",
      ]),
    );
  });

  it.each([
    ["un coordinador", async () => (await crearUsuarios()).coordi._id],
    ["un usuario que no existe", async () => new Types.ObjectId()],
  ])("no deja asignar a %s", async (_, id) => {
    const res = await request(app)
      .post(URL)
      .set("Authorization", COORDINADOR)
      .send(datos({ voluntarios: [await id()] }));

    expect(res.status).toBe(400);
    expect(res.body.error).toBe("Hay voluntarios elegidos que no existen o no son voluntarios");
    expect(await Campania.countDocuments()).toBe(0);
  });

  it.each([[["cualquiera"]], ["no-es-lista"]])("con voluntarios %j responde 400", async (voluntarios) => {
    const res = await request(app).post(URL).set("Authorization", COORDINADOR).send(datos({ voluntarios }));

    expect(res.status).toBe(400);
    expect(res.body.error).toBe("Los voluntarios tienen que ser una lista de usuarios válidos");
  });
});

describe("GET /api/campanias (listado)", () => {
  async function cargar() {
    await Campania.create([
      datos({ nombre: "Pasada", fechaInicio: dia(-10), fechaFin: dia(-1) }),
      datos({ nombre: "Termina hoy", fechaInicio: dia(-3), fechaFin: dia(0) }),
      datos({ nombre: "Empieza hoy", fechaInicio: dia(0), fechaFin: dia(4) }),
      datos({ nombre: "Futura", fechaInicio: dia(1), fechaFin: dia(2) }),
    ]);
  }
  const nombres = (res: request.Response) => res.body.campanias.map((c: { nombre: string }) => c.nombre);

  it("lista paginado, la que empieza mas tarde primero", async () => {
    await cargar();

    const res = await request(app).get(`${URL}?limite=3`).set("Authorization", COORDINADOR);

    expect(res.body).toMatchObject({ total: 4, pagina: 1, limite: 3 });
    expect(nombres(res)).toEqual(["Futura", "Empieza hoy", "Termina hoy"]);
  });

  it.each([
    ["PROXIMA", ["Futura"]],
    ["EN_CURSO", ["Empieza hoy", "Termina hoy"]],
    ["FINALIZADA", ["Pasada"]],
  ])("filtra por estado %s (calculado con las fechas)", async (estado, esperadas) => {
    await cargar();

    const res = await request(app).get(`${URL}?estado=${estado}`).set("Authorization", COORDINADOR);

    expect(nombres(res)).toEqual(esperadas);
  });

  it("busca por nombre", async () => {
    await cargar();

    const res = await request(app).get(`${URL}?busqueda=futu`).set("Authorization", COORDINADOR);

    expect(nombres(res)).toEqual(["Futura"]);
  });

  it("con un estado que no existe responde 400", async () => {
    const res = await request(app).get(`${URL}?estado=SUSPENDIDA`).set("Authorization", COORDINADOR);

    expect(res.status).toBe(400);
    expect(res.body.error).toBe("El estado SUSPENDIDA no existe");
  });
});

describe("PUT y DELETE /api/campanias/:id", () => {
  it("PUT reemplaza la campaña, incluidos los voluntarios", async () => {
    const { ana, beto } = await crearUsuarios();
    const campania = await Campania.create({ ...datos(), voluntarios: [ana._id] });

    const res = await request(app)
      .put(`${URL}/${campania._id}`)
      .set("Authorization", COORDINADOR)
      .send(datos({ nombre: "Colecta de invierno", voluntarios: [beto._id] }));

    expect(res.status).toBe(200);
    expect(res.body.campania.nombre).toBe("Colecta de invierno");
    expect(res.body.campania.voluntarios.map((v: { nombre: string }) => v.nombre)).toEqual(["Beto Díaz"]);
  });

  it("PUT valida las fechas igual que al crear", async () => {
    const campania = await Campania.create(datos());

    const res = await request(app)
      .put(`${URL}/${campania._id}`)
      .set("Authorization", COORDINADOR)
      .send(datos({ fechaInicio: diaApi(10) }));

    expect(res.status).toBe(400);
    expect(res.body.detalles).toEqual(["La fecha de fin no puede ser anterior a la de inicio"]);
  });

  it("DELETE la borra (204) y despues ya no existe (404)", async () => {
    const campania = await Campania.create(datos());

    const borrar = await request(app).delete(`${URL}/${campania._id}`).set("Authorization", COORDINADOR);
    const despues = await request(app).get(`${URL}/${campania._id}`).set("Authorization", COORDINADOR);

    expect(borrar.status).toBe(204);
    expect(despues.status).toBe(404);
    expect(despues.body.error).toBe("No existe la campaña");
  });
});
