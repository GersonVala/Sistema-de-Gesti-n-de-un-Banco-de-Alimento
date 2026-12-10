// rutas de productos. en app.ts se monta en /api/productos
// permisos (matriz de roles): todos ven (el voluntario elige productos al registrar donaciones),
// solo el coordinador arma el catalogo (crea, edita y borra)
import { Router } from "express";
import { actualizar, crear, eliminar, listar, obtener } from "../controllers/productos.controller.js";
import { requireAuth, requireRol } from "../middleware/auth.js";
import { ROL } from "../models/usuario.model.js";

export const productosRoutes = Router();

productosRoutes.use(requireAuth);

productosRoutes.get("/", listar);
productosRoutes.get("/:id", obtener);
productosRoutes.post("/", requireRol(ROL.COORDINADOR), crear);
productosRoutes.put("/:id", requireRol(ROL.COORDINADOR), actualizar);
productosRoutes.delete("/:id", requireRol(ROL.COORDINADOR), eliminar);
