// el controller es el puente entre HTTP y el service:
// saca los datos del pedido (req), llama al service y arma la respuesta (res) con su codigo
// no tiene try/catch: en express 5 si el service tira un error, llega solo al middleware de errores
import type { Request, Response } from "express";
import * as authService from "../services/auth.service.js";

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
