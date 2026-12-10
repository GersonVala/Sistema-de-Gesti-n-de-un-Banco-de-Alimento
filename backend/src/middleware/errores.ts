import type { ErrorRequestHandler, RequestHandler } from "express";
import mongoose from "mongoose";
import { logger } from "../config/logger.js";
import { ErrorHttp } from "../utils/error-http.js";

// se pone DESPUES de todas las rutas: si un pedido llego hasta aca es xq ninguna ruta lo atendio
// no responde directo, arma un ErrorHttp 404 y se lo pasa al manejador de abajo con next(error)
// asi TODAS las respuestas de error salen del mismo lugar y con el mismo formato
export const rutaNoEncontrada: RequestHandler = (req, _res, next) => {
  next(new ErrorHttp(404, `No existe la ruta ${req.method} ${req.originalUrl}`));
};

// el error de mongo cuando se repite un campo unique (ej el email del usuario) tiene code 11000
// no es un tipo de mongoose, asi q lo reviso a mano. "err is ..." le dice a TS q si da true, err tiene esa forma
function esDuplicado(err: unknown): err is { code: number; keyValue?: Record<string, unknown> } {
  return typeof err === "object" && err !== null && "code" in err && err.code === 11000;
}

// el error q tira express.json() cuando el body no es un JSON valido (ej le falta una llave)
function esJsonInvalido(err: unknown): boolean {
  return typeof err === "object" && err !== null && "type" in err && err.type === "entity.parse.failed";
}

// el manejador de errores: express lo reconoce como tal xq recibe 4 parametros (err, req, res, next)
// le llega cualquier error: un throw en un controller, un next(error), o una promesa rechazada
// (en express 5 los errores de las funciones async llegan solos, no hace falta try/catch en cada controller)
// siempre responde { error: "mensaje" } para q el front sepa donde leerlo
export const manejarErrores: ErrorRequestHandler = (err, req, res, next) => {
  // si ya se empezo a mandar la respuesta no puedo cambiar el status, se lo dejo al manejador de express
  if (res.headersSent) {
    next(err);
    return;
  }

  // 1) errores q tiramos nosotros a proposito: ya traen su codigo
  if (err instanceof ErrorHttp) {
    res.status(err.status).json({ error: err.message });
    return;
  }

  // 2) no paso las validaciones del schema (required, min, enum...) -> 400 Bad Request
  // err.errors tiene un error por cada campo q fallo, mando todos los mensajes en "detalles"
  if (err instanceof mongoose.Error.ValidationError) {
    // si un campo trae un valor del tipo equivocado (ej un texto donde va un numero) mongoose lo reporta
    // como CastError ADENTRO de la validacion, con un mensaje en ingles y datos internos: lo traduzco
    const detalles = Object.values(err.errors).map((e) =>
      e instanceof mongoose.Error.CastError ? `El valor de "${e.path}" no es válido` : e.message,
    );
    res.status(400).json({ error: "Los datos enviados no son válidos", detalles });
    return;
  }

  // 3) un valor q no se pudo convertir al tipo del schema, el caso tipico es un id mal escrito en la URL -> 400
  if (err instanceof mongoose.Error.CastError) {
    res.status(400).json({ error: `El valor de "${err.path}" no es válido` });
    return;
  }

  // 4) campo unique repetido -> 409 Conflict (el pedido esta bien armado pero choca con algo q ya existe)
  if (esDuplicado(err)) {
    const campo = Object.keys(err.keyValue ?? {})[0] ?? "dato";
    res.status(409).json({ error: `Ya existe un registro con ese ${campo}` });
    return;
  }

  // 5) el body no es JSON valido -> 400
  if (esJsonInvalido(err)) {
    res.status(400).json({ error: "El cuerpo del pedido no es un JSON válido" });
    return;
  }

  // 6) cualquier otra cosa es un error nuestro (un bug) -> 500
  // este SI va al log con el stack, para poder encontrarlo despues en logs/errores.log
  // al cliente no le mando el detalle: podria mostrar cosas internas del server
  logger.error(`${req.method} ${req.originalUrl}`, err);
  res.status(500).json({ error: "Error interno del servidor" });
};
