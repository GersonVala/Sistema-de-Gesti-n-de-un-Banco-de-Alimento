// el puente entre HTTP y el service de productos (mismo patron q donantes y organizaciones)
import type { Request, Response } from "express";
import * as productoService from "../services/producto.service.js";
import { leerPaginacion } from "../utils/paginacion.js";

// elijo campo por campo lo q se puede cargar: cualquier otro campo del body se ignora
function datosDelBody(body: unknown): productoService.DatosProducto {
  const { nombre, categoria, unidadMedida } = (body ?? {}) as productoService.DatosProducto;
  return { nombre, categoria, unidadMedida };
}

// GET /api/productos?pagina=1&limite=10&categoria=LACTEOS&busqueda=leche
export async function listar(req: Request, res: Response): Promise<void> {
  const filtros = { categoria: req.query.categoria, busqueda: req.query.busqueda };
  res.status(200).json(await productoService.listar(filtros, leerPaginacion(req.query)));
}

// GET /api/productos/:id
export async function obtener(req: Request<{ id: string }>, res: Response): Promise<void> {
  res.status(200).json({ producto: await productoService.obtener(req.params.id) });
}

// POST /api/productos
export async function crear(req: Request, res: Response): Promise<void> {
  res.status(201).json({ producto: await productoService.crear(datosDelBody(req.body)) });
}

// PUT /api/productos/:id
export async function actualizar(req: Request<{ id: string }>, res: Response): Promise<void> {
  res.status(200).json({ producto: await productoService.actualizar(req.params.id, datosDelBody(req.body)) });
}

// DELETE /api/productos/:id -> 204 sin contenido
export async function eliminar(req: Request<{ id: string }>, res: Response): Promise<void> {
  await productoService.eliminar(req.params.id);
  res.status(204).end();
}
