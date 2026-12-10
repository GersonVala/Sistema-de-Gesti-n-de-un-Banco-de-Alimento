// el puente entre HTTP y el service de solicitudes de restablecimiento
import type { Request, Response } from "express";
import * as solicitudService from "../services/solicitud.service.js";
import { leerPaginacion } from "../utils/paginacion.js";

// GET /api/solicitudes?pagina=1&limite=10&estado=PENDIENTE
export async function listar(req: Request, res: Response): Promise<void> {
  res.status(200).json(await solicitudService.listar(req.query.estado, leerPaginacion(req.query)));
}

// POST /api/solicitudes/:id/resolver con { password }
export async function resolver(req: Request<{ id: string }>, res: Response): Promise<void> {
  const { password } = (req.body ?? {}) as { password?: unknown };
  res.status(200).json({ solicitud: await solicitudService.resolver(req.params.id, password) });
}
