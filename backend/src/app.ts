// express es el framework para armar el server y las rutas
import express from "express";
// cors deja q el front (q corre en otro puerto) le pueda pegar al back, sino el navegador lo bloquea
import cors from "cors";
import { manejarErrores, rutaNoEncontrada } from "./middleware/errores.js";
import { authRoutes } from "./routes/auth.routes.js";
import { campaniasRoutes } from "./routes/campanias.routes.js";
import { donacionesRoutes } from "./routes/donaciones.routes.js";
import { donantesRoutes } from "./routes/donantes.routes.js";
import { entregasRoutes } from "./routes/entregas.routes.js";
import { organizacionesRoutes } from "./routes/organizaciones.routes.js";
import { panelRoutes } from "./routes/panel.routes.js";
import { productosRoutes } from "./routes/productos.routes.js";
import { solicitudesRoutes } from "./routes/solicitudes.routes.js";
import { stockRoutes } from "./routes/stock.routes.js";
import { usuariosRoutes } from "./routes/usuarios.routes.js";

// aca se crea la app. este archivo solo la CONFIGURA, no la arranca (eso esta en index.ts)
// lo separo asi para q despues los tests con supertest puedan usar la app sin levantar el server
export const app = express();

// middlewares: funciones q se ejecutan en cada pedido antes de llegar a la ruta
app.use(cors());
// express.json() lee el body en JSON y lo deja en req.body, sin esto req.body llega vacio
app.use(express.json());

// ruta de prueba para ver si el server esta vivo
// el _ en _req es xq no lo uso, es para q no se queje TS
// status 200 = todo ok
app.get("/api/health", (_req, res) => {
  res.status(200).json({ status: "ok" });
});

// rutas de la api: cada grupo tiene su archivo en routes/ y se monta con un prefijo
app.use("/api/auth", authRoutes);
app.use("/api/campanias", campaniasRoutes);
app.use("/api/donantes", donantesRoutes);
app.use("/api/donaciones", donacionesRoutes);
app.use("/api/entregas", entregasRoutes);
app.use("/api/organizaciones", organizacionesRoutes);
app.use("/api/panel", panelRoutes);
app.use("/api/productos", productosRoutes);
app.use("/api/solicitudes", solicitudesRoutes);
app.use("/api/stock", stockRoutes);
app.use("/api/usuarios", usuariosRoutes);

// ---- estos dos van SIEMPRE al final, despues de todas las rutas ----
// el orden importa: express prueba los app.use/app.get de arriba hacia abajo
// 1) si ninguna ruta atendio el pedido, cae aca y se convierte en un 404
app.use(rutaNoEncontrada);
// 2) todos los errores (los de las rutas y el 404 de arriba) terminan aca
app.use(manejarErrores);
