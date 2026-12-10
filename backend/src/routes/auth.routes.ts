// las rutas de autenticacion. el Router es como una mini app con sus propias rutas
// en app.ts se "monta" en /api/auth, asi q "/registro" aca queda como /api/auth/registro
import { Router } from "express";
import { login, recuperar, registro, yo } from "../controllers/auth.controller.js";
import { requireAuth } from "../middleware/auth.js";

export const authRoutes = Router();

// POST xq las dos crean algo (un usuario o una sesion) y mandan datos en el body
authRoutes.post("/registro", registro);
authRoutes.post("/login", login);
// POST xq crea una solicitud de restablecimiento
authRoutes.post("/recuperar", recuperar);

// GET xq solo lee. requireAuth va antes: si no hay token valido, el controller ni se ejecuta
authRoutes.get("/yo", requireAuth, yo);
