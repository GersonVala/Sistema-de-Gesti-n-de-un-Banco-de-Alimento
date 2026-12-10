// rutas de entregas. en app.ts se monta en /api/entregas
// permisos (matriz de roles): todos ven, solo el coordinador arma entregas (decide a quien va el stock)
import { Router } from "express";
import { crear, obtener } from "../controllers/entregas.controller.js";
import { requireAuth, requireRol } from "../middleware/auth.js";
import { ROL } from "../models/usuario.model.js";

export const entregasRoutes = Router();

entregasRoutes.use(requireAuth);

entregasRoutes.get("/:id", obtener);
entregasRoutes.post("/", requireRol(ROL.COORDINADOR), crear);
