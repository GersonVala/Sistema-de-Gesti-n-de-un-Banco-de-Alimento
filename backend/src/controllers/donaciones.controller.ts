// el puente entre HTTP y el service de donaciones
import type { Request, Response } from "express";
import * as donacionService from "../services/donacion.service.js";

// elijo campo por campo lo q se puede cargar, tambien adentro de cada lote
// (asi un cliente no puede mandar, por ejemplo, cuanto queda disponible)
function datosDelBody(body: unknown): donacionService.DatosDonacion {
  const { donante, fechaIngreso, lotes } = (body ?? {}) as donacionService.DatosDonacion;
  return {
    donante,
    fechaIngreso,
    lotes: Array.isArray(lotes)
      ? lotes.map((lote) => {
          const { producto, cantidad, fechaVencimiento } = (lote ?? {}) as donacionService.DatosLote;
          return { producto, cantidad, fechaVencimiento };
        })
      : undefined,
  } as donacionService.DatosDonacion;
}

// POST /api/donaciones -> la donacion con todos sus lotes
export async function crear(req: Request, res: Response): Promise<void> {
  res.status(201).json({ donacion: await donacionService.crear(datosDelBody(req.body)) });
}

// GET /api/donaciones/:id
export async function obtener(req: Request<{ id: string }>, res: Response): Promise<void> {
  res.status(200).json({ donacion: await donacionService.obtener(req.params.id) });
}
