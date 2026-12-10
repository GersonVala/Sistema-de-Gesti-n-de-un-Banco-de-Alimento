// rutas del stock. en app.ts se monta en /api/stock
// permisos: lo ven todos (el voluntario necesita saber q hay para armar una entrega)
import { Router } from "express";
import { listar, porVencer } from "../controllers/stock.controller.js";
import { requireAuth } from "../middleware/auth.js";

export const stockRoutes = Router();

stockRoutes.use(requireAuth);

stockRoutes.get("/", listar);
stockRoutes.get("/por-vencer", porVencer);
