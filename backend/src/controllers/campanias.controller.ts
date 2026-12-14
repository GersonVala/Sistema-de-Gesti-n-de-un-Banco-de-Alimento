// el puente entre HTTP y el service de campañas
// a cada funcion del service le paso req.usuario: lo q se ve depende de quien pregunta
import type { Request, Response } from "express";
import * as campaniaService from "../services/campania.service.js";
import type { DatosToken } from "../services/auth.service.js";
import { leerPaginacion } from "../utils/paginacion.js";

// elijo campo por campo lo q se puede cargar: cualquier otro campo del body se ignora
function datosDelBody(body: unknown): campaniaService.DatosCampania {
  const { nombre, descripcion, lugar, fechaInicio, fechaFin, voluntarios } = (body ?? {}) as campaniaService.DatosCampania;
  return { nombre, descripcion, lugar, fechaInicio, fechaFin, voluntarios };
}

// requireAuth ya corrio en la ruta: req.usuario siempre esta
const quien = (req: Request<unknown>) => req.usuario as DatosToken;

// GET /api/campanias?pagina=1&limite=10&estado=EN_CURSO&busqueda=club
export async function listar(req: Request, res: Response): Promise<void> {
  const { estado, busqueda, fecha } = req.query;
  res.status(200).json(await campaniaService.listar(quien(req), { estado, busqueda, fecha }, leerPaginacion(req.query)));
}

// GET /api/campanias/:id
export async function obtener(req: Request<{ id: string }>, res: Response): Promise<void> {
  res.status(200).json({ campania: await campaniaService.obtener(quien(req), req.params.id) });
}

// POST /api/campanias
export async function crear(req: Request, res: Response): Promise<void> {
  res.status(201).json({ campania: await campaniaService.crear(datosDelBody(req.body)) });
}

// PUT /api/campanias/:id
export async function actualizar(req: Request<{ id: string }>, res: Response): Promise<void> {
  res.status(200).json({ campania: await campaniaService.actualizar(quien(req), req.params.id, datosDelBody(req.body)) });
}

// DELETE /api/campanias/:id -> 204 sin contenido
export async function eliminar(req: Request<{ id: string }>, res: Response): Promise<void> {
  await campaniaService.eliminar(quien(req), req.params.id);
  res.status(204).end();
}
