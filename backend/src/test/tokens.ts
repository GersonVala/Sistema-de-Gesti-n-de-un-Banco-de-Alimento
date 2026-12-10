// tokens para los tests de rutas protegidas: firmados con el mismo secreto q usa la app
// asi no hace falta registrar y loguear un usuario en cada test (eso ya se prueba en auth.routes.test.ts)
import jwt from "jsonwebtoken";
import { Types } from "mongoose";
import { env } from "../config/env.js";
import { ROL, type Rol } from "../models/usuario.model.js";

// el header Authorization listo para usar: .set("Authorization", como(ROL.COORDINADOR))
export function como(rol: Rol): string {
  return `Bearer ${jwt.sign({ id: new Types.ObjectId().toString(), rol }, env.JWT_SECRET)}`;
}

export const COORDINADOR = como(ROL.COORDINADOR);
export const VOLUNTARIO = como(ROL.VOLUNTARIO);
