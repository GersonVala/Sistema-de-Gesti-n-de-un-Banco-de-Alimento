// punto de entrada, es lo q corre npm run dev
// env va primero para q se cargue el .env antes q todo lo demas
// los imports llevan .js aunque el archivo sea .ts, es la regla de ES Modules en node (apunta al archivo ya convertido a js)
import { env } from "./config/env.js";
import mongoose from "mongoose";
import { conectarDB } from "./config/db.js";
import { logger } from "./config/logger.js";
import { app } from "./app.js";

// si algo falla al arrancar: lo anoto en el log y termino el proceso
// OJO: no uso process.exit(1) directo xq corta todo en el acto y winston no llega a escribir el archivo
// en cambio cierro la conexion a mongo y marco exitCode = 1: node termina solo cuando no le queda nada pendiente
// (incluida la escritura del log) y sale con codigo 1 = "termino con error"
async function terminarConError(mensaje: string): Promise<void> {
  logger.error(mensaje);
  await mongoose.disconnect();
  process.exitCode = 1;
}

// primero conecto a la base y DESPUES levanto el server
// si el server arrancara sin base, el primer pedido q use mongo fallaria
async function iniciar(): Promise<void> {
  try {
    await conectarDB();
  } catch (error) {
    // el error del catch es "unknown" en TS, por eso chequeo q sea un Error antes de leer .message
    const mensaje = error instanceof Error ? error.message : String(error);
    await terminarConError(`No se pudo conectar a MongoDB: ${mensaje}`);
    return;
  }

  // arranca el server en el puerto del .env
  // en express 5 si falla (ej el puerto ya esta ocupado) el error llega aca
  app.listen(env.PORT, (error) => {
    if (error) {
      void terminarConError(`No se pudo levantar el servidor: ${error.message}`);
      return;
    }
    logger.info(`Servidor corriendo en http://localhost:${env.PORT}`);
  });
}

iniciar();
