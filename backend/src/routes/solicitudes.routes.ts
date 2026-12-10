// rutas de las solicitudes de restablecimiento. en app.ts se monta en /api/solicitudes. todo es del coordinador
import { Router } from "express";
import { listar, resolver } from "../controllers/solicitudes.controller.js";
import { requireAuth, requireRol } from "../middleware/auth.js";
import { ROL } from "../models/usuario.model.js";

export const solicitudesRoutes = Router();

solicitudesRoutes.use(requireAuth, requireRol(ROL.COORDINADOR));

solicitudesRoutes.get("/", listar);
// POST y no PATCH: es una ACCION (resolver) q toca dos documentos, no la edicion de un campo
solicitudesRoutes.post("/:id/resolver", resolver);
