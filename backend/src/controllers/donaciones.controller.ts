// el puente entre HTTP y el service de donaciones
import type { Request, Response } from "express";
import * as donacionService from "../services/donacion.service.js";
import { leerPaginacion } from "../utils/paginacion.js";

// elijo campo por campo lo q se puede cargar, tambien adentro de cada lote
// (asi un cliente no puede mandar, por ejemplo, cuanto queda disponible)
function datosDelBody(body: unknown): donacionService.DatosDonacion {
  const { donante, fechaIngreso, campania, lotes } = (body ?? {}) as donacionService.DatosDonacion;
  return {
    donante,
    fechaIngreso,
    campania,
    lotes: Array.isArray(lotes)
      ? lotes.map((lote) => {
          const { producto, cantidad, fechaVencimiento } = (lote ?? {}) as donacionService.DatosLote;
          return { producto, cantidad, fechaVencimiento };
        })
      : undefined,
  } as donacionService.DatosDonacion;
}

// GET /api/donaciones?pagina=1&limite=10&donante=<id>&campania=<id>&desde=2026-11-01&hasta=2026-11-30
export async function listar(req: Request, res: Response): Promise<void> {
  const { donante, campania, desde, hasta } = req.query;
  const filtros = { donante, campania, desde, hasta };
  res.status(200).json(await donacionService.listar(filtros, leerPaginacion(req.query)));
}

// POST /api/donaciones -> la donacion con todos sus lotes
export async function crear(req: Request, res: Response): Promise<void> {
  // req.usuario lo deja requireAuth: hace falta para saber en q campañas puede cargar
  res.status(201).json({ donacion: await donacionService.crear(datosDelBody(req.body), req.usuario!) });
}

// GET /api/donaciones/:id
export async function obtener(req: Request<{ id: string }>, res: Response): Promise<void> {
  res.status(200).json({ donacion: await donacionService.obtener(req.params.id) });
}
