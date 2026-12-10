// rutas de usuarios. en app.ts se monta en /api/usuarios. todo es del coordinador
import { Router } from "express";
import { listarVoluntarios } from "../controllers/usuarios.controller.js";
import { requireAuth, requireRol } from "../middleware/auth.js";
import { ROL } from "../models/usuario.model.js";

export const usuariosRoutes = Router();

usuariosRoutes.use(requireAuth, requireRol(ROL.COORDINADOR));

usuariosRoutes.get("/voluntarios", listarVoluntarios);
