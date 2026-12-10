// rutas de organizaciones. en app.ts se monta en /api/organizaciones
// permisos (matriz de roles): todos ven, solo el coordinador crea, edita y borra
// (a quien se le entrega es una decision de gestion, no carga del dia a dia como los donantes)
import { Router } from "express";
import { actualizar, crear, eliminar, listar, obtener } from "../controllers/organizaciones.controller.js";
import { requireAuth, requireRol } from "../middleware/auth.js";
import { ROL } from "../models/usuario.model.js";

export const organizacionesRoutes = Router();

organizacionesRoutes.use(requireAuth);

organizacionesRoutes.get("/", listar);
organizacionesRoutes.get("/:id", obtener);
organizacionesRoutes.post("/", requireRol(ROL.COORDINADOR), crear);
organizacionesRoutes.put("/:id", requireRol(ROL.COORDINADOR), actualizar);
organizacionesRoutes.delete("/:id", requireRol(ROL.COORDINADOR), eliminar);
