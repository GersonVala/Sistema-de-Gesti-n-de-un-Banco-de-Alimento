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
// "AAAA-MM" de una fecha de calendario
const mesDe = (fecha: Date) => fecha.toISOString().slice(0, 7);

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

  it("trae los lotes por vencer en 7 dias", async () => {
    await cargar();

    const res = await request(app).get(URL).set("Authorization", COORDINADOR);

    const { lotesPorVencer } = res.body.resumen;
    expect(lotesPorVencer).toHaveLength(1);
    expect(lotesPorVencer[0]).toMatchObject({ producto: { nombre: "Leche" }, diasRestantes: 2 });
  });

  it("trae el stock disponible de cada producto (el mismo calculo q la pantalla de stock), por nombre, con el total", async () => {
    await cargar();

    const res = await request(app).get(URL).set("Authorization", COORDINADOR);

    const { stock } = res.body.resumen;
    expect(stock.total).toBe(3);
    // las manzanas estan todas vencidas: aparecen con 0 disponible y lo vencido aparte (hay q descartarlo)
    expect(stock.productos.map((p: { nombre: string; disponible: number; vencido: number }) => [p.nombre, p.disponible, p.vencido])).toEqual([
      ["Arroz", 10, 0],
      ["Leche", 4, 0],
      ["Manzanas", 0, 5],
    ]);
    expect(stock.productos[0]).toMatchObject({ categoria: "ALMACEN", unidadMedida: "KG" });
  });

  it("el stock del panel trae hasta 10 productos, aunque haya mas (el resto esta en la pantalla de stock)", async () => {
    const productos = await Producto.insertMany(
      Array.from({ length: 12 }, (_, i) => ({ nombre: `Producto ${String(i).padStart(2, "0")}`, categoria: "ALMACEN", unidadMedida: "KG" })),
    );
    await Lote.insertMany(
      productos.map((p) => ({ donacion: new Types.ObjectId(), producto: p._id, cantidad: 1, cantidadDisponible: 1, fechaVencimiento: dia(30) })),
    );

    const res = await request(app).get(URL).set("Authorization", COORDINADOR);

    expect(res.body.resumen.stock.productos).toHaveLength(10);
    expect(res.body.resumen.stock.total).toBe(12);
  });

  it("donaciones y entregas hechas por mes: los ultimos 6 meses, del mas viejo al actual, con los meses en 0", async () => {
    await cargar();

    const res = await request(app).get(URL).set("Authorization", COORDINADOR);

    const porMes = res.body.resumen.porMes;
    expect(porMes).toHaveLength(6);
    expect(porMes.at(-1)).toEqual({ mes: mesDe(primeroDelMes()), donaciones: 2, entregas: 1 });
    // el mes pasado: la donacion del dia anterior al primero. las entregas pendientes o canceladas no cuentan
    const mesPasado = new Date(primeroDelMes().getTime() - UN_DIA);
    expect(porMes.at(-2)).toEqual({ mes: mesDe(mesPasado), donaciones: 1, entregas: 0 });
    expect(porMes.slice(0, 4).every((m: { donaciones: number; entregas: number }) => m.donaciones === 0 && m.entregas === 0)).toBe(
      true,
    );
    // ordenados y seguidos (ej "2026-07" ... "2026-12")
    expect([...porMes.map((m: { mes: string }) => m.mes)].sort()).toEqual(porMes.map((m: { mes: string }) => m.mes));
  });

  it("las organizaciones con mas entregas hechas en los ultimos 6 meses: las 5 primeras, de mayor a menor", async () => {
    const item = [{ lote: new Types.ObjectId(), cantidad: 1 }];
    const nombres = ["Hogar", "Comedor", "Merendero", "Club", "Parroquia", "Escuela"];
    const orgs = await Organizacion.create(nombres.map((nombre) => ({ nombre, direccion: "Calle 1", personasAsistidas: 10 })));
    // Hogar 1, Comedor 6, Merendero 3, Club 2, Parroquia 4, Escuela 5 entregas hechas
    const cantidades = [1, 6, 3, 2, 4, 5];
    await Entrega.create(
      orgs.flatMap((org, i) => Array.from({ length: cantidades[i]! }, () => ({ organizacion: org._id, fecha: dia(-3), estado: "ENTREGADA" as const, items: item }))),
    );
    // no cuentan: las pendientes, las canceladas y las de hace mas de 6 meses
    await Entrega.create([
      { organizacion: orgs[0]!._id, fecha: dia(1), estado: "PENDIENTE", items: item },
      { organizacion: orgs[0]!._id, fecha: dia(-3), estado: "CANCELADA", items: item },
      { organizacion: orgs[0]!._id, fecha: dia(-3), estado: "CANCELADA", items: item },
      { organizacion: orgs[0]!._id, fecha: dia(-400), estado: "ENTREGADA", items: item },
      { organizacion: orgs[0]!._id, fecha: dia(-400), estado: "ENTREGADA", items: item },
    ]);

    const res = await request(app).get(URL).set("Authorization", COORDINADOR);

    expect(res.body.resumen.organizacionesConMasEntregas).toEqual([
      { nombre: "Comedor", entregas: 6 },
      { nombre: "Escuela", entregas: 5 },
      { nombre: "Parroquia", entregas: 4 },
      { nombre: "Merendero", entregas: 3 },
      { nombre: "Club", entregas: 2 },
    ]);
  });

  it("cuantos productos tienen stock en cada categoria: todas, en el orden del catalogo (las vacias en 0)", async () => {
    await cargar();

    const res = await request(app).get(URL).set("Authorization", COORDINADOR);

    // arroz (almacen) y leche (lacteos). las manzanas estan vencidas: no suman
    expect(res.body.resumen.productosPorCategoria).toEqual([
      { categoria: "ALMACEN", productos: 1 },
      { categoria: "LACTEOS", productos: 1 },
      { categoria: "FRUTAS_Y_VERDURAS", productos: 0 },
      { categoria: "CARNES", productos: 0 },
      { categoria: "BEBIDAS", productos: 0 },
      { categoria: "HIGIENE_Y_LIMPIEZA", productos: 0 },
      { categoria: "OTROS", productos: 0 },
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
      porMes: res.body.resumen.porMes,
      organizacionesConMasEntregas: [],
      productosPorCategoria: res.body.resumen.productosPorCategoria,
      stock: { productos: [], total: 0 },
    });
    expect(res.body.resumen.porMes.every((m: { donaciones: number; entregas: number }) => m.donaciones === 0 && m.entregas === 0)).toBe(
      true,
    );
    expect(res.body.resumen.productosPorCategoria.every((c: { productos: number }) => c.productos === 0)).toBe(true);
  });
});
