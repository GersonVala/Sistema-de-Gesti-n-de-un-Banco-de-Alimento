// tests de /api/stock: cuanto hay de cada producto (sin contar lo vencido) y q lotes vencen pronto
// las fechas se arman relativas a "hoy" (el de Argentina) asi los tests andan cualquier dia
import { describe, expect, it } from "vitest";
import request from "supertest";
import { Types } from "mongoose";
import { app } from "../app.js";
import { Lote } from "../models/lote.model.js";
import { Producto } from "../models/producto.model.js";
import { hoyEnArgentina } from "../utils/fechas.js";
import { VOLUNTARIO } from "../test/tokens.js";

const UN_DIA = 24 * 60 * 60 * 1000;
// dia(0) = hoy, dia(3) = en 3 dias, dia(-1) = ayer
const dia = (n: number) => new Date(hoyEnArgentina().getTime() + n * UN_DIA);

async function cargarStock() {
  const arroz = await Producto.create({ nombre: "Arroz", categoria: "ALMACEN", unidadMedida: "KG" });
  const leche = await Producto.create({ nombre: "Leche", categoria: "LACTEOS", unidadMedida: "LITRO" });
  const fideos = await Producto.create({ nombre: "Fideos", categoria: "ALMACEN", unidadMedida: "KG" });
  await Producto.create({ nombre: "Jabón", categoria: "HIGIENE_Y_LIMPIEZA", unidadMedida: "UNIDAD" });

  const lote = (producto: typeof arroz, cantidadDisponible: number, vence: number) => ({
    donacion: new Types.ObjectId(),
    producto: producto._id,
    cantidad: Math.max(cantidadDisponible, 1),
    cantidadDisponible,
    fechaVencimiento: dia(vence),
  });
  await Lote.insertMany([
    lote(arroz, 10, 30),
    lote(arroz, 4, 8),
    lote(arroz, 2.5, -1), // vencido ayer
    lote(arroz, 0, 3), // ya se entrego todo
    lote(leche, 20, 0), // vence hoy: todavia se puede entregar
    lote(leche, 6, 7),
    lote(fideos, 0, 40), // fideos: no queda nada
  ]);
  return { arroz, leche };
}

describe("GET /api/stock", () => {
  it("sin token responde 401", async () => {
    expect((await request(app).get("/api/stock")).status).toBe(401);
  });

  it("suma lo disponible de cada producto, separa lo vencido y saltea los productos sin nada", async () => {
    await cargarStock();

    const res = await request(app).get("/api/stock").set("Authorization", VOLUNTARIO);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ total: 2, pagina: 1, limite: 10 });
    expect(res.body.stock).toEqual([
      {
        _id: expect.any(String),
        nombre: "Arroz",
        categoria: "ALMACEN",
        unidadMedida: "KG",
        disponible: 14,
        vencido: 2.5,
        proximoVencimiento: dia(8).toISOString(),
      },
      {
        _id: expect.any(String),
        nombre: "Leche",
        categoria: "LACTEOS",
        unidadMedida: "LITRO",
        disponible: 26,
        vencido: 0,
        proximoVencimiento: dia(0).toISOString(),
      },
    ]);
  });

  it("un producto con todo vencido aparece con disponible 0 (para q se vea q hay q descartarlo)", async () => {
    const yogur = await Producto.create({ nombre: "Yogur", categoria: "LACTEOS", unidadMedida: "UNIDAD" });
    await Lote.create({
      donacion: new Types.ObjectId(),
      producto: yogur._id,
      cantidad: 12,
      cantidadDisponible: 12,
      fechaVencimiento: dia(-3),
    });

    const res = await request(app).get("/api/stock").set("Authorization", VOLUNTARIO);

    expect(res.body.stock).toEqual([expect.objectContaining({ nombre: "Yogur", disponible: 0, vencido: 12, proximoVencimiento: null })]);
  });

  it("filtra por categoria y por nombre", async () => {
    await cargarStock();

    const lacteos = await request(app).get("/api/stock?categoria=LACTEOS").set("Authorization", VOLUNTARIO);
    const busqueda = await request(app).get("/api/stock?busqueda=ARR").set("Authorization", VOLUNTARIO);

    expect(lacteos.body.stock.map((p: { nombre: string }) => p.nombre)).toEqual(["Leche"]);
    expect(busqueda.body.stock.map((p: { nombre: string }) => p.nombre)).toEqual(["Arroz"]);
  });

  it("pagina: total cuenta solo los productos con stock", async () => {
    await cargarStock();

    const res = await request(app).get("/api/stock?limite=1&pagina=2").set("Authorization", VOLUNTARIO);

    expect(res.body.total).toBe(2);
    expect(res.body.stock.map((p: { nombre: string }) => p.nombre)).toEqual(["Leche"]);
  });

  it("una categoria q no existe responde 400", async () => {
    const res = await request(app).get("/api/stock?categoria=JUGUETES").set("Authorization", VOLUNTARIO);

    expect(res.status).toBe(400);
    expect(res.body.error).toBe("La categoría JUGUETES no existe");
  });
});

describe("GET /api/stock/por-vencer", () => {
  it("por defecto: los lotes con algo disponible q vencen de hoy a 7 dias, el mas urgente primero", async () => {
    await cargarStock();

    const res = await request(app).get("/api/stock/por-vencer").set("Authorization", VOLUNTARIO);

    expect(res.status).toBe(200);
    expect(res.body.dias).toBe(7);
    expect(
      res.body.lotes.map((l: { producto: { nombre: string }; cantidadDisponible: number; diasRestantes: number }) => [
        l.producto.nombre,
        l.cantidadDisponible,
        l.diasRestantes,
      ]),
    ).toEqual([
      ["Leche", 20, 0],
      ["Leche", 6, 7],
    ]);
    expect(res.body.lotes[0].producto.unidadMedida).toBe("LITRO");
  });

  it("con ?dias=10 tambien trae el arroz q vence en 8", async () => {
    await cargarStock();

    const res = await request(app).get("/api/stock/por-vencer?dias=10").set("Authorization", VOLUNTARIO);

    expect(res.body.lotes.map((l: { diasRestantes: number }) => l.diasRestantes)).toEqual([0, 7, 8]);
  });

  it.each(["0", "61", "2.5", "pocos"])("con dias=%s responde 400", async (dias) => {
    const res = await request(app).get(`/api/stock/por-vencer?dias=${dias}`).set("Authorization", VOLUNTARIO);

    expect(res.status).toBe(400);
    expect(res.body.error).toBe("Los días tienen que ser un número entero entre 1 y 60");
  });
});
