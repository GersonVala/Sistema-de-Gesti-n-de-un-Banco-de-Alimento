// esto corre antes de cada archivo de tests (lo configure en vitest.config.ts, setupFiles)
// levanta un mongo de mentira en memoria: los tests NUNCA tocan la base de atlas
import { afterAll, afterEach, beforeAll } from "vitest";
import mongoose from "mongoose";
import { MongoMemoryReplSet } from "mongodb-memory-server";

// es un "replica set" (y no un mongo suelto) xq las TRANSACCIONES solo andan en un replica set
// (registrar una donacion guarda la donacion y sus lotes en una transaccion). atlas ya es un replica set
// con 1 solo nodo alcanza: no hace falta copiar los datos a otros, solo q mongo habilite las transacciones
let mongo: MongoMemoryReplSet;

// beforeAll = una vez antes de todos los tests del archivo: prendo la base y me conecto
beforeAll(async () => {
  mongo = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(mongo.getUri());
});

// afterEach = despues de CADA test: vacio todas las colecciones
// asi cada test arranca de cero y no depende de lo q dejo el anterior
afterEach(async () => {
  const colecciones = Object.values(mongoose.connection.collections);
  await Promise.all(colecciones.map((coleccion) => coleccion.deleteMany({})));
});

// afterAll = una vez al final: me desconecto y apago la base (sino el proceso queda colgado)
afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});
