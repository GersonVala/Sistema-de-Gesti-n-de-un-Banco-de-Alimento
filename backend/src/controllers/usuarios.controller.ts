// el puente entre HTTP y el service de usuarios
import type { Request, Response } from "express";
import * as usuarioService from "../services/usuario.service.js";
import { leerPaginacion } from "../utils/paginacion.js";

// GET /api/usuarios/voluntarios?busqueda=ana
export async function listarVoluntarios(req: Request, res: Response): Promise<void> {
  res.status(200).json(await usuarioService.listarVoluntarios(req.query.busqueda, leerPaginacion(req.query)));
}

export async function listar(req: Request, res: Response): Promise<void> {
  const { busqueda, rol } = req.query;
  res.status(200).json(await usuarioService.listar({ busqueda, rol }, leerPaginacion(req.query)));
}

// solo los campos q se pueden cargar (lo demas del body se ignora)
function datosDelBody(body: unknown): usuarioService.DatosUsuario {
  const { nombre, email, password, rol } = (body ?? {}) as usuarioService.DatosUsuario;
  return { nombre, email, password, rol };
}

export async function crear(req: Request, res: Response): Promise<void> {
  const usuario = await usuarioService.crear(datosDelBody(req.body));
  res.status(201).json({ usuario });
}

export async function actualizar(req: Request<{ id: string }>, res: Response): Promise<void> {
  // la contraseña q venga en el body la ignora el service: no se cambia desde aca
  // req.usuario lo pone requireAuth: es quien hace el pedido (para no dejarlo cambiarse su propio rol)
  const usuario = await usuarioService.actualizar(req.params.id, datosDelBody(req.body), req.usuario!);
  res.status(200).json({ usuario });
}
