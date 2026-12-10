// el puente entre HTTP y el service del panel
import type { Request, Response } from "express";
import * as panelService from "../services/panel.service.js";

// GET /api/panel
export async function resumen(_req: Request, res: Response): Promise<void> {
  res.status(200).json({ resumen: await panelService.resumen() });
}
