// el puente entre HTTP y el service de entregas
import type { Request, Response } from "express";
import * as entregaService from "../services/entrega.service.js";
import { leerPaginacion } from "../utils/paginacion.js";

// elijo campo por campo lo q se puede cargar (el estado y de q lotes sale cada cosa los decide el back)
function datosDelBody(body: unknown): entregaService.DatosEntrega {
  const { organizacion, fecha, items } = (body ?? {}) as entregaService.DatosEntrega;
  return {
    organizacion,
    fecha,
    items: Array.isArray(items)
      ? items.map((item) => {
          const { producto, cantidad } = (item ?? {}) as entregaService.DatosItem;
          return { producto, cantidad };
        })
      : undefined,
  } as entregaService.DatosEntrega;
}

// GET /api/entregas?pagina=1&limite=10&organizacion=<id>&estado=PENDIENTE&desde=2026-12-01&hasta=2026-12-31
export async function listar(req: Request, res: Response): Promise<void> {
  const { organizacion, estado, desde, hasta } = req.query;
  res.status(200).json(await entregaService.listar({ organizacion, estado, desde, hasta }, leerPaginacion(req.query)));
}

// PATCH /api/entregas/:id/estado con { estado: "ENTREGADA" | "CANCELADA" }
export async function cambiarEstado(req: Request<{ id: string }>, res: Response): Promise<void> {
  const { estado } = (req.body ?? {}) as { estado?: unknown };
  res.status(200).json({ entrega: await entregaService.cambiarEstado(req.params.id, estado) });
}

// POST /api/entregas
export async function crear(req: Request, res: Response): Promise<void> {
  res.status(201).json({ entrega: await entregaService.crear(datosDelBody(req.body)) });
}

// GET /api/entregas/:id
export async function obtener(req: Request<{ id: string }>, res: Response): Promise<void> {
  res.status(200).json({ entrega: await entregaService.obtener(req.params.id) });
}
