// rutas de usuarios. en app.ts se monta en /api/usuarios. todo es del coordinador
import { Router } from "express";
import { actualizar, crear, listar, listarVoluntarios } from "../controllers/usuarios.controller.js";
import { requireAuth, requireRol } from "../middleware/auth.js";
import { ROL } from "../models/usuario.model.js";

export const usuariosRoutes = Router();

usuariosRoutes.use(requireAuth, requireRol(ROL.COORDINADOR));

usuariosRoutes.get("/voluntarios", listarVoluntarios);
// gestion de usuarios: el coordinador ve a todos, da de alta (con el rol q elija) y edita nombre, email y rol
usuariosRoutes.get("/", listar);
usuariosRoutes.post("/", crear);
usuariosRoutes.put("/:id", actualizar);
