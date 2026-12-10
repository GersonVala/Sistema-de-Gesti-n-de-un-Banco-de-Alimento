// tests del manejador de errores: armo una app chiquita de prueba con rutas q fallan a proposito
// y verifico q cada tipo de error salga con su codigo y su mensaje
// los errores son REALES (los tira mongoose contra la base en memoria), no inventados
import { describe, expect, it, vi } from "vitest";
import express from "express";
import request from "supertest";
import { manejarErrores } from "./errores.js";
import { ErrorHttp } from "../utils/error-http.js";
import { ROL, Usuario } from "../models/usuario.model.js";
import { logger } from "../config/logger.js";

// un usuario valido para reusar en los tests (uso ROL.VOLUNTARIO y no el texto suelto, asi TS controla q el rol exista)
const usuarioValido = { nombre: "Ana", email: "ana@mail.com", password: "clave123", rol: ROL.VOLUNTARIO };

// la app de prueba: cada ruta provoca un error distinto y al final esta el manejador
const app = express();
app.get("/error-http", () => {
  throw new ErrorHttp(403, "No tenés permiso");
});
app.get("/error-http-con-detalles", () => {
  throw new ErrorHttp(400, "Los datos enviados no son válidos", ["Lote 1: La cantidad es obligatoria"]);
});
app.get("/validacion", async () => {
  // le faltan nombre, password y rol (son required)
  await Usuario.create({ email: "ana@mail.com" });
});
app.get("/tipo-equivocado", async () => {
  // un objeto donde va un texto: mongoose no lo puede convertir y lo reporta ADENTRO de la validacion
  await Usuario.create({ ...usuarioValido, nombre: { texto: "Ana" } as unknown as string });
});
app.get("/id-invalido", async () => {
  // "abc" no es un ObjectId, mongoose no lo puede convertir
  await Usuario.findById("abc");
});
app.get("/duplicado", async () => {
  // init espera a q se cree el indice unique del email, sino el duplicado no se detecta
  await Usuario.init();
  await Usuario.create(usuarioValido);
  await Usuario.create(usuarioValido);
});
app.get("/bug", () => {
  throw new Error("se rompio algo");
});
app.use(manejarErrores);

describe("manejarErrores", () => {
  it("usa el codigo y el mensaje de un ErrorHttp", async () => {
    const res = await request(app).get("/error-http");

    expect(res.status).toBe(403);
    expect(res.body).toEqual({ error: "No tenés permiso" });
  });

  it("si el ErrorHttp trae detalles, los manda en la respuesta", async () => {
    const res = await request(app).get("/error-http-con-detalles");

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: "Los datos enviados no son válidos", detalles: ["Lote 1: La cantidad es obligatoria"] });
  });

  it("responde 400 con el detalle de cada campo si falla la validacion de mongoose", async () => {
    const res = await request(app).get("/validacion");

    expect(res.status).toBe(400);
    expect(res.body.error).toBe("Los datos enviados no son válidos");
    // un mensaje por cada campo obligatorio q falto
    expect(res.body.detalles).toHaveLength(3);
  });

  it("traduce un valor del tipo equivocado adentro de la validacion (y no deja el mensaje en ingles de mongoose)", async () => {
    const res = await request(app).get("/tipo-equivocado");

    expect(res.status).toBe(400);
    expect(res.body.detalles).toEqual(['El valor de "nombre" no es válido']);
  });

  it("responde 400 si un id no tiene el formato correcto", async () => {
    const res = await request(app).get("/id-invalido");

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'El valor de "_id" no es válido' });
  });

  it("responde 409 si se repite un campo unico", async () => {
    const res = await request(app).get("/duplicado");

    expect(res.status).toBe(409);
    expect(res.body).toEqual({ error: "Ya existe un registro con ese email" });
  });

  it("responde 500 sin mostrar el detalle y lo anota en el log", async () => {
    // Arrange: espio logger.error para saber si lo llamaron (spyOn no cambia lo q hace, solo lo registra)
    const espia = vi.spyOn(logger, "error");

    // Act
    const res = await request(app).get("/bug");

    // Assert: al cliente le llega un mensaje generico, el detalle va solo al log
    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: "Error interno del servidor" });
    expect(espia).toHaveBeenCalledOnce();

    // dejo el logger como estaba para los otros tests
    espia.mockRestore();
  });
});
