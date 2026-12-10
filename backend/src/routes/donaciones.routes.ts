// rutas de donaciones. en app.ts se monta en /api/donaciones
// permisos (matriz de roles): registrar donaciones es la tarea diaria del voluntario, asi q pueden todos
import { Router } from "express";
import { crear, obtener } from "../controllers/donaciones.controller.js";
import { requireAuth } from "../middleware/auth.js";

export const donacionesRoutes = Router();

donacionesRoutes.use(requireAuth);

donacionesRoutes.get("/:id", obtener);
donacionesRoutes.post("/", crear);
