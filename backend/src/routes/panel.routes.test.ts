// tests de /api/panel: el resumen del coordinador en un solo pedido
// las fechas se arman relativas a hoy (el de Argentina) asi los tests andan cualquier dia
import { describe, expect, it } from "vitest";
import request from "supertest";
import { Types } from "mongoose";
import { app } from "../app.js";
import { Donacion } from "../models/donacion.model.js";
import { Entrega } from "../models/entrega.model.js";
import { Lote } from "../models/lote.model.js";
import { Organizacion } from "../models/organizacion.model.js";
import { Producto } from "../models/producto.model.js";
import { SolicitudRestablecimiento } from "../models/solicitud-restablecimiento.model.js";
import { hoyEnArgentina } from "../utils/fechas.js";
import { COORDINADOR, VOLUNTARIO } from "../test/tokens.js";

const URL = "/api/panel";
const UN_DIA = 24 * 60 * 60 * 1000;
const dia = (n: number) => new Date(hoyEnArgentina().getTime() + n * UN_DIA);
// el primer dia del mes actual (en Argentina)
const primeroDelMes = () => new Date(`${hoyEnArgentina().toISOString().slice(0, 7)}-01T00:00:00.000Z`);

async function cargar() {
  const arroz = await Producto.create({ nombre: "Arroz", categoria: "ALMACEN", unidadMedida: "KG" });
  const leche = await Producto.create({ nombre: "Leche", categoria: "LACTEOS", unidadMedida: "LITRO" });
  const manzanas = await Producto.create({ nombre: "Manzanas", categoria: "FRUTAS_Y_VERDURAS", unidadMedida: "KG" });
  const comedor = await Organizacion.create({ nombre: "Comedor Los Pibes", direccion: "Av. Rivadavia 8450", personasAsistidas: 120 });

  const lote = (producto: typeof arroz, cantidadDisponible: number, vence: number) => ({
    donacion: new Types.ObjectId(),
    producto: producto._id,
    cantidad: Math.max(cantidadDisponible, 1),
    cantidadDisponible,
    fechaVencimiento: dia(vence),
  });
  await Lote.insertMany([lote(arroz, 10, 60), lote(leche, 4, 2), lote(manzanas, 5, -1), lote(leche, 0, 1)]);

  // del mes: hoy y el primero del mes. del mes pasado: el dia anterior al primero
  const donante = new Types.ObjectId();
  await Donacion.create([
    { donante, fechaIngreso: dia(0) },
    { donante, fechaIngreso: primeroDelMes() },
    { donante, fechaIngreso: new Date(primeroDelMes().getTime() - UN_DIA) },
  ]);

  const item = [{ lote: new Types.ObjectId(), cantidad: 1 }];
  await Entrega.create([
    { organizacion: comedor._id, fecha: dia(5), estado: "PENDIENTE", items: item },
    // una pendiente atrasada: sigue siendo lo primero q hay q mirar
    { organizacion: comedor._id, fecha: dia(-2), estado: "PENDIENTE", items: item },
    { organizacion: comedor._id, fecha: dia(1), estado: "PENDIENTE", items: item },
    { organizacion: comedor._id, fecha: dia(0), estado: "ENTREGADA", items: item },
    { organizacion: comedor._id, fecha: dia(3), estado: "CANCELADA", items: item },
  ]);

  await SolicitudRestablecimiento.create([
    { usuario: new Types.ObjectId() },
    { usuario: new Types.ObjectId() },
    { usuario: new Types.ObjectId(), estado: "RESUELTA" },
  ]);
}

describe("GET /api/panel", () => {
  it("sin token 401, y es solo del coordinador (403)", async () => {
    expect((await request(app).get(URL)).status).toBe(401);
    expect((await request(app).get(URL).set("Authorization", VOLUNTARIO)).status).toBe(403);
  });

  it("devuelve los numeros del resumen", async () => {
    await cargar();

    const res = await request(app).get(URL).set("Authorization", COORDINADOR);

    expect(res.status).toBe(200);
    expect(res.body.resumen).toMatchObject({
      // arroz y leche: las manzanas estan vencidas y el lote de leche en 0 no suma
      productosConStock: 2,
      donacionesDelMes: 2,
      entregasPendientes: 3,
      solicitudesPendientes: 2,
    });
  });

  it("trae las proximas entregas pendientes, la mas atrasada primero, con la organizacion", async () => {
    await cargar();

    const res = await request(app).get(URL).set("Authorization", COORDINADOR);

    const entregas = res.body.resumen.proximasEntregas;
    expect(entregas.map((e: { fecha: string }) => e.fecha)).toEqual([dia(-2), dia(1), dia(5)].map((d) => d.toISOString()));
    expect(entregas[0].organizacion.nombre).toBe("Comedor Los Pibes");
    expect(entregas[0].items).toBeUndefined();
  });

  it("trae los lotes por vencer en 7 dias y el stock (sin lo vencido)", async () => {
    await cargar();

    const res = await request(app).get(URL).set("Authorization", COORDINADOR);

    const { lotesPorVencer, stock } = res.body.resumen;
    expect(lotesPorVencer).toHaveLength(1);
    expect(lotesPorVencer[0]).toMatchObject({ producto: { nombre: "Leche" }, diasRestantes: 2 });
    expect(stock.map((p: { nombre: string; disponible: number }) => [p.nombre, p.disponible])).toEqual([
      ["Arroz", 10],
      ["Leche", 4],
      ["Manzanas", 0],
    ]);
  });

  it("con la base vacia responde todo en cero (no se rompe)", async () => {
    const res = await request(app).get(URL).set("Authorization", COORDINADOR);

    expect(res.body.resumen).toEqual({
      productosConStock: 0,
      donacionesDelMes: 0,
      entregasPendientes: 0,
      solicitudesPendientes: 0,
      proximasEntregas: [],
      lotesPorVencer: [],
      stock: [],
    });
  });
});
