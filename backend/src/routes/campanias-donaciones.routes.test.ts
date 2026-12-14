// tests de la conexion entre campañas y donaciones: una donacion puede decir en q colecta se recibio
// asi se sabe cuanto junta cada campaña
import { describe, expect, it } from "vitest";
import request from "supertest";
import { app } from "../app.js";
import { Campania } from "../models/campania.model.js";
import { Donacion } from "../models/donacion.model.js";
import { Donante } from "../models/donante.model.js";
import { Producto } from "../models/producto.model.js";
import { ROL, Usuario } from "../models/usuario.model.js";
import { hoyEnArgentina } from "../utils/fechas.js";
import { COORDINADOR, tokenDe } from "../test/tokens.js";

const UN_DIA = 24 * 60 * 60 * 1000;
// una fecha de calendario a n dias de hoy (negativo = ya paso)
const dia = (n: number) => new Date(hoyEnArgentina().getTime() + n * UN_DIA);
const diaApi = (n: number) => dia(n).toISOString().slice(0, 10);

// una campaña q va de hace 2 dias a dentro de 2 (en curso), con Ana asignada; Beto no esta
async function preparar() {
  const [ana, beto] = await Usuario.create([
    { nombre: "Ana Sosa", email: "ana@mail.com", password: "secreta123", rol: ROL.VOLUNTARIO },
    { nombre: "Beto Díaz", email: "beto@mail.com", password: "secreta123", rol: ROL.VOLUNTARIO },
  ]);
  const club = await Campania.create({
    nombre: "Colecta en el club",
    lugar: "Club Villa Sur",
    fechaInicio: dia(-2),
    fechaFin: dia(2),
    voluntarios: [ana!._id],
  });
  const donante = await Donante.create({ nombre: "Vecinos del barrio", tipo: "PARTICULAR" });
  const arroz = await Producto.create({ nombre: "Arroz", categoria: "ALMACEN", unidadMedida: "KG" });
  return { ana: ana!, beto: beto!, club, donante, arroz };
}

// una donacion de un lote, recibida el dia "ingreso" (dias desde hoy)
function donacion(donante: string, producto: string, cambios: Record<string, unknown> = {}) {
  return {
    donante,
    fechaIngreso: diaApi(0),
    lotes: [{ producto, cantidad: 5, fechaVencimiento: diaApi(60) }],
    ...cambios,
  };
}

describe("registrar una donacion recibida en una campaña", () => {
  it("el coordinador la registra con su campaña y el detalle dice de que campaña vino", async () => {
    const { club, donante, arroz } = await preparar();

    const res = await request(app)
      .post("/api/donaciones")
      .set("Authorization", COORDINADOR)
      .send(donacion(donante.id, arroz.id, { campania: club.id }));

    expect(res.status).toBe(201);
    expect(res.body.donacion.campania).toMatchObject({ _id: club.id, nombre: "Colecta en el club" });
    expect((await Donacion.findById(res.body.donacion._id))?.campania?.toString()).toBe(club.id);
  });

  it("un voluntario asignado a la campaña puede registrarla", async () => {
    const { ana, club, donante, arroz } = await preparar();

    const res = await request(app)
      .post("/api/donaciones")
      .set("Authorization", tokenDe(ana))
      .send(donacion(donante.id, arroz.id, { campania: club.id }));

    expect(res.status).toBe(201);
  });

  it("un voluntario NO asignado no puede (400, igual que si no existiera) y no se guarda nada", async () => {
    const { beto, club, donante, arroz } = await preparar();

    const res = await request(app)
      .post("/api/donaciones")
      .set("Authorization", tokenDe(beto))
      .send(donacion(donante.id, arroz.id, { campania: club.id }));

    expect(res.status).toBe(400);
    expect(res.body.detalles).toContain("No existe la campaña elegida");
    expect(await Donacion.countDocuments()).toBe(0);
  });

  it("si la campaña no existe responde 400", async () => {
    const { donante, arroz } = await preparar();
    const otra = await Campania.create({ nombre: "Borrada", lugar: "X", fechaInicio: dia(-1), fechaFin: dia(1) });
    await otra.deleteOne();

    const res = await request(app)
      .post("/api/donaciones")
      .set("Authorization", COORDINADOR)
      .send(donacion(donante.id, arroz.id, { campania: otra.id }));

    expect(res.status).toBe(400);
    expect(res.body.detalles).toContain("No existe la campaña elegida");
  });

  it("si el id de la campaña no es valido responde 400", async () => {
    const { donante, arroz } = await preparar();

    const res = await request(app)
      .post("/api/donaciones")
      .set("Authorization", COORDINADOR)
      .send(donacion(donante.id, arroz.id, { campania: "no-es-un-id" }));

    expect(res.status).toBe(400);
  });

  it("la fecha de ingreso tiene que caer dentro de la campaña (los dos extremos incluidos)", async () => {
    const { club, donante, arroz } = await preparar();
    const registrar = (ingreso: number) =>
      request(app)
        .post("/api/donaciones")
        .set("Authorization", COORDINADOR)
        .send(donacion(donante.id, arroz.id, { campania: club.id, fechaIngreso: diaApi(ingreso) }));

    const antes = await registrar(-3);
    expect(antes.status).toBe(400);
    expect(antes.body.detalles).toContain(
      `La fecha de ingreso tiene que estar dentro de la campaña (del ${formatear(dia(-2))} al ${formatear(dia(2))})`,
    );
    expect((await registrar(-2)).status).toBe(201);
  });

  it("sin campaña se sigue registrando como siempre", async () => {
    const { donante, arroz } = await preparar();

    const res = await request(app).post("/api/donaciones").set("Authorization", COORDINADOR).send(donacion(donante.id, arroz.id));

    expect(res.status).toBe(201);
    expect(res.body.donacion.campania).toBeUndefined();
  });
});

describe("listados", () => {
  it("el listado de donaciones muestra la campaña y se puede filtrar por campaña", async () => {
    const { club, donante, arroz } = await preparar();
    const registrar = (cambios: Record<string, unknown>) =>
      request(app).post("/api/donaciones").set("Authorization", COORDINADOR).send(donacion(donante.id, arroz.id, cambios));
    await registrar({ campania: club.id });
    await registrar({});

    const todas = await request(app).get("/api/donaciones").set("Authorization", COORDINADOR);
    expect(todas.body.total).toBe(2);
    // la donacion sin campaña tambien aparece (no se pierde al buscar la campaña)
    expect(todas.body.donaciones).toHaveLength(2);
    const conCampania = todas.body.donaciones.find((d: { campania?: unknown }) => d.campania);
    expect(conCampania.campania).toEqual({ _id: club.id, nombre: "Colecta en el club" });

    const delClub = await request(app).get(`/api/donaciones?campania=${club.id}`).set("Authorization", COORDINADOR);
    expect(delClub.body.total).toBe(1);
    expect(delClub.body.donaciones[0].campania.nombre).toBe("Colecta en el club");
  });

  it("filtrar por una campaña que no es un id responde 400", async () => {
    const res = await request(app).get("/api/donaciones?campania=cualquiera").set("Authorization", COORDINADOR);
    expect(res.status).toBe(400);
  });

  it("cada campaña del listado dice cuantas donaciones recibio", async () => {
    const { club, donante, arroz } = await preparar();
    const vacia = await Campania.create({ nombre: "Sin nada", lugar: "Escuela", fechaInicio: dia(5), fechaFin: dia(6) });
    for (let i = 0; i < 2; i++) {
      await request(app)
        .post("/api/donaciones")
        .set("Authorization", COORDINADOR)
        .send(donacion(donante.id, arroz.id, { campania: club.id }));
    }

    const res = await request(app).get("/api/campanias").set("Authorization", COORDINADOR);

    const porNombre = Object.fromEntries(
      res.body.campanias.map((c: { nombre: string; cantidadDonaciones: number }) => [c.nombre, c.cantidadDonaciones]),
    );
    expect(porNombre).toEqual({ [club.nombre]: 2, [vacia.nombre]: 0 });
  });

  it("?fecha= trae solo las campañas que estan activas ese dia (para elegirla al registrar)", async () => {
    const { club } = await preparar();
    await Campania.create({ nombre: "Más adelante", lugar: "Escuela", fechaInicio: dia(5), fechaFin: dia(6) });

    const hoy = await request(app).get(`/api/campanias?fecha=${diaApi(0)}`).set("Authorization", COORDINADOR);
    expect(hoy.body.campanias.map((c: { nombre: string }) => c.nombre)).toEqual([club.nombre]);

    const borde = await request(app).get(`/api/campanias?fecha=${diaApi(6)}`).set("Authorization", COORDINADOR);
    expect(borde.body.campanias.map((c: { nombre: string }) => c.nombre)).toEqual(["Más adelante"]);

    const mal = await request(app).get("/api/campanias?fecha=ayer").set("Authorization", COORDINADOR);
    expect(mal.status).toBe(400);
  });
});

describe("borrar una campaña", () => {
  it("con donaciones registradas no se puede (409) y la campaña sigue", async () => {
    const { club, donante, arroz } = await preparar();
    await request(app)
      .post("/api/donaciones")
      .set("Authorization", COORDINADOR)
      .send(donacion(donante.id, arroz.id, { campania: club.id }));

    const res = await request(app).delete(`/api/campanias/${club.id}`).set("Authorization", COORDINADOR);

    expect(res.status).toBe(409);
    expect(res.body.error).toBe("No se puede borrar la campaña porque tiene donaciones registradas");
    expect(await Campania.exists({ _id: club._id })).toBeTruthy();
  });
});

// dd/mm/aaaa, como se lo muestra el mensaje a la persona
function formatear(fecha: Date): string {
  const [anio, mes, diaDelMes] = fecha.toISOString().slice(0, 10).split("-");
  return `${diaDelMes}/${mes}/${anio}`;
}
