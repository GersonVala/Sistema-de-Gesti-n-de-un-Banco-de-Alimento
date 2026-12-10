// rutas de entregas. en app.ts se monta en /api/entregas
// permisos (matriz de roles): todos ven, solo el coordinador arma entregas (decide a quien va el stock)
import { Router } from "express";
import { cambiarEstado, crear, listar, obtener } from "../controllers/entregas.controller.js";
import { requireAuth, requireRol } from "../middleware/auth.js";
import { ROL } from "../models/usuario.model.js";

export const entregasRoutes = Router();

entregasRoutes.use(requireAuth);

entregasRoutes.get("/", listar);
entregasRoutes.get("/:id", obtener);
entregasRoutes.post("/", requireRol(ROL.COORDINADOR), crear);
// PATCH y no PUT: cambia un solo campo, y no cualquier cambio (solo PENDIENTE -> ENTREGADA o CANCELADA)
entregasRoutes.patch("/:id/estado", requireRol(ROL.COORDINADOR), cambiarEstado);
