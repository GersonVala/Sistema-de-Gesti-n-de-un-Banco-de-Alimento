// el controller es el puente entre HTTP y el service:
// saca los datos del pedido (req), llama al service y arma la respuesta (res) con su codigo
// no tiene try/catch: en express 5 si el service tira un error, llega solo al middleware de errores
import type { Request, Response } from "express";
import * as authService from "../services/auth.service.js";
import { ErrorHttp } from "../utils/error-http.js";

// POST /api/auth/registro
export async function registro(req: Request, res: Response): Promise<void> {
  // req.body puede venir vacio (undefined) si no mandaron nada, por eso el ?? {}
  // elijo campo por campo: el rol NO se pasa, aunque venga en el body
  const { nombre, email, password } = req.body ?? {};
  const usuario = await authService.registrar({ nombre, email, password });
  // 201 Created = se creo algo nuevo
  res.status(201).json({ usuario });
}

// POST /api/auth/login
export async function login(req: Request, res: Response): Promise<void> {
  const { email, password } = req.body ?? {};
  const resultado = await authService.iniciarSesion(email, password);
  // 200 OK con { token, usuario }
  res.status(200).json(resultado);
}

// GET /api/auth/yo (protegida con requireAuth, asi q req.usuario ya viene cargado)
export async function yo(req: Request, res: Response): Promise<void> {
  // TS no sabe q requireAuth corrio antes, por eso lo chequeo igual
  if (!req.usuario) {
    throw new ErrorHttp(401, "Tenés que iniciar sesión");
  }
  const usuario = await authService.obtenerUsuario(req.usuario.id);
  res.status(200).json({ usuario });
}

// POST /api/auth/recuperar
export async function recuperar(req: Request, res: Response): Promise<void> {
  const { email } = req.body ?? {};
  await authService.solicitarRestablecimiento(email);
  // 202 Accepted = "lo recibi y se va a procesar despues" (lo resuelve un coordinador, no al instante)
  // el mensaje es el mismo exista o no el email
  res.status(202).json({
    mensaje: "Si el email está registrado, un coordinador va a recibir tu pedido y te va a asignar una contraseña nueva.",
  });
}
