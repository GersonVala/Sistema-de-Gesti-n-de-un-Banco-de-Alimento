// ruta del panel. en app.ts se monta en /api/panel. es solo del coordinador (matriz de roles)
import { Router } from "express";
import { resumen } from "../controllers/panel.controller.js";
import { requireAuth, requireRol } from "../middleware/auth.js";
import { ROL } from "../models/usuario.model.js";

export const panelRoutes = Router();

panelRoutes.get("/", requireAuth, requireRol(ROL.COORDINADOR), resumen);
