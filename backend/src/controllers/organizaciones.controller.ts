// el puente entre HTTP y el service de organizaciones (mismo patron q donantes.controller)
import type { Request, Response } from "express";
import * as organizacionService from "../services/organizacion.service.js";
import { leerPaginacion } from "../utils/paginacion.js";

// elijo campo por campo lo q se puede cargar: cualquier otro campo del body se ignora
function datosDelBody(body: unknown): organizacionService.DatosOrganizacion {
  const { nombre, direccion, telefono, personasAsistidas } = (body ?? {}) as organizacionService.DatosOrganizacion;
  return { nombre, direccion, telefono, personasAsistidas };
}

// GET /api/organizaciones?pagina=1&limite=10&busqueda=comedor
export async function listar(req: Request, res: Response): Promise<void> {
  const resultado = await organizacionService.listar(req.query.busqueda, leerPaginacion(req.query));
  res.status(200).json(resultado);
}

// GET /api/organizaciones/:id
export async function obtener(req: Request<{ id: string }>, res: Response): Promise<void> {
  const organizacion = await organizacionService.obtener(req.params.id);
  res.status(200).json({ organizacion });
}

// POST /api/organizaciones
export async function crear(req: Request, res: Response): Promise<void> {
  const organizacion = await organizacionService.crear(datosDelBody(req.body));
  res.status(201).json({ organizacion });
}

// PUT /api/organizaciones/:id
export async function actualizar(req: Request<{ id: string }>, res: Response): Promise<void> {
  const organizacion = await organizacionService.actualizar(req.params.id, datosDelBody(req.body));
  res.status(200).json({ organizacion });
}

// DELETE /api/organizaciones/:id -> 204 sin contenido
export async function eliminar(req: Request<{ id: string }>, res: Response): Promise<void> {
  await organizacionService.eliminar(req.params.id);
  res.status(204).end();
}
