// los 2 middlewares de seguridad. se encadenan en cada ruta q haga falta proteger:
//   router.delete("/:id", requireAuth, requireRol(ROL.COORDINADOR), eliminar)
// primero requireAuth (quien sos?) y despues requireRol (podes hacer esto?)
import type { RequestHandler } from "express";
import type { Rol } from "../models/usuario.model.js";
import { verificarToken } from "../services/auth.service.js";
import { ErrorHttp } from "../utils/error-http.js";

// 401 si no hay token o no es valido. si esta todo bien deja el usuario en req.usuario
export const requireAuth: RequestHandler = (req, _res, next) => {
  // el front lo manda en el header asi: Authorization: Bearer eyJhbGciOi...
  const header = req.headers.authorization;
  if (!header) {
    throw new ErrorHttp(401, "Tenés que iniciar sesión");
  }

  // separo "Bearer" del token. si no empieza con Bearer, no es el formato q espero
  const [tipo, token] = header.split(" ");
  if (tipo !== "Bearer" || !token) {
    throw new ErrorHttp(401, "Token inválido");
  }

  // verificarToken tira 401 si la firma no coincide o si vencio
  req.usuario = verificarToken(token);
  // next() = sigo con el proximo middleware o el controller
  next();
};

// recibe los roles permitidos y DEVUELVE un middleware (es una funcion q fabrica middlewares)
// ...roles = puede recibir uno o varios: requireRol(ROL.COORDINADOR) o requireRol(ROL.COORDINADOR, ROL.VOLUNTARIO)
export function requireRol(...roles: Rol[]): RequestHandler {
  return (req, _res, next) => {
    // si llega sin usuario es q alguien se olvido de poner requireAuth antes en la ruta
    if (!req.usuario) {
      throw new ErrorHttp(401, "Tenés que iniciar sesión");
    }
    // 403 = se quien sos (401 ya paso), pero tu rol no puede hacer esto
    if (!roles.includes(req.usuario.rol)) {
      throw new ErrorHttp(403, "No tenés permiso para hacer esto");
    }
    next();
  };
}
