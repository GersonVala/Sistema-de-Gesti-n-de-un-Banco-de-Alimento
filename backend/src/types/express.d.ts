// "declaration merging": le agrego un campo al tipo Request de express SIN tocar la libreria
// TS junta (merge) esta interface con la q ya existe y el resultado tiene los 2
// asi en cualquier controller puedo usar req.usuario y TS sabe q tiene id y rol
// (es un .d.ts = solo tipos, no genera codigo)
import type { DatosToken } from "../services/auth.service.js";

declare global {
  namespace Express {
    interface Request {
      // lo completa requireAuth con lo q venia adentro del token
      // es opcional (?) xq en las rutas sin requireAuth no esta
      usuario?: DatosToken;
    }
  }
}

// el export vacio hace q este archivo sea un "modulo" (sino el declare global no funciona)
export {};
