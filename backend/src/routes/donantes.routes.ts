// rutas de donantes. en app.ts se monta en /api/donantes
// permisos (matriz de roles): todos ven y crean (el voluntario carga donantes al registrar donaciones),
// solo el coordinador edita y borra
import { Router } from "express";
import { actualizar, crear, eliminar, listar, obtener } from "../controllers/donantes.controller.js";
import { requireAuth, requireRol } from "../middleware/auth.js";
import { ROL } from "../models/usuario.model.js";

export const donantesRoutes = Router();

// use = este middleware corre ANTES de todas las rutas de este router: todas piden sesion
donantesRoutes.use(requireAuth);

donantesRoutes.get("/", listar);
donantesRoutes.get("/:id", obtener);
donantesRoutes.post("/", crear);
// requireRol despues de requireAuth: primero se sabe quien es, despues si puede
donantesRoutes.put("/:id", requireRol(ROL.COORDINADOR), actualizar);
donantesRoutes.delete("/:id", requireRol(ROL.COORDINADOR), eliminar);
