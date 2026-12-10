// el puente entre HTTP y el service de donantes: saca datos del pedido, llama al service y responde
// sin try/catch: en express 5 los errores llegan solos al middleware de errores
import type { Request, Response } from "express";
import * as donanteService from "../services/donante.service.js";
import { leerPaginacion } from "../utils/paginacion.js";

// elijo campo por campo lo q se puede cargar: si mandan _id, createdAt o cualquier otra cosa, se ignora
// (si pasara req.body entero, alguien podria pisar campos q no deberia)
function datosDelBody(body: unknown): donanteService.DatosDonante {
  const { nombre, tipo, email, telefono } = (body ?? {}) as donanteService.DatosDonante;
  return { nombre, tipo, email, telefono };
}

// GET /api/donantes?pagina=1&limite=10&tipo=EMPRESA&busqueda=super
export async function listar(req: Request, res: Response): Promise<void> {
  const paginacion = leerPaginacion(req.query);
  const resultado = await donanteService.listar({ tipo: req.query.tipo, busqueda: req.query.busqueda }, paginacion);
  res.status(200).json(resultado);
}

// GET /api/donantes/:id
export async function obtener(req: Request<{ id: string }>, res: Response): Promise<void> {
  const donante = await donanteService.obtener(req.params.id);
  res.status(200).json({ donante });
}

// POST /api/donantes
export async function crear(req: Request, res: Response): Promise<void> {
  const donante = await donanteService.crear(datosDelBody(req.body));
  res.status(201).json({ donante });
}

// PUT /api/donantes/:id
export async function actualizar(req: Request<{ id: string }>, res: Response): Promise<void> {
  const donante = await donanteService.actualizar(req.params.id, datosDelBody(req.body));
  res.status(200).json({ donante });
}

// DELETE /api/donantes/:id
// 204 No Content = salio bien y no hay nada para devolver (el donante ya no existe)
export async function eliminar(req: Request<{ id: string }>, res: Response): Promise<void> {
  await donanteService.eliminar(req.params.id);
  res.status(204).end();
}
