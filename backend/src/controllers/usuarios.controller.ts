// el puente entre HTTP y el service de usuarios
import type { Request, Response } from "express";
import * as usuarioService from "../services/usuario.service.js";
import { leerPaginacion } from "../utils/paginacion.js";

// GET /api/usuarios/voluntarios?busqueda=ana
export async function listarVoluntarios(req: Request, res: Response): Promise<void> {
  res.status(200).json(await usuarioService.listarVoluntarios(req.query.busqueda, leerPaginacion(req.query)));
}
