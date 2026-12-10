// rutas de campañas. en app.ts se monta en /api/campanias
// permisos (matriz de roles): el coordinador hace todo. el voluntario solo VE las campañas donde esta asignado
import { Router } from "express";
import { actualizar, crear, eliminar, listar, obtener } from "../controllers/campanias.controller.js";
import { requireAuth, requireRol } from "../middleware/auth.js";
import { ROL } from "../models/usuario.model.js";

export const campaniasRoutes = Router();

campaniasRoutes.use(requireAuth);

campaniasRoutes.get("/", listar);
campaniasRoutes.get("/:id", obtener);
campaniasRoutes.post("/", requireRol(ROL.COORDINADOR), crear);
campaniasRoutes.put("/:id", requireRol(ROL.COORDINADOR), actualizar);
campaniasRoutes.delete("/:id", requireRol(ROL.COORDINADOR), eliminar);
