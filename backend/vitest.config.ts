import { defineConfig } from "vitest/config";

// configuracion de vitest (el q corre los tests). lo lee solo cuando hago npm test
export default defineConfig({
  test: {
    // los tests son los archivos *.test.ts adentro de src, al lado del codigo q prueban (como dice el apunte)
    include: ["src/**/*.test.ts"],
    // este archivo corre antes de cada archivo de tests: prende la base en memoria
    setupFiles: ["src/test/setup.ts"],
    // variables de entorno SOLO para los tests
    // NODE_ENV test apaga el logger (asi no ensucia la consola ni los archivos de logs/)
    // MONGO_URI tiene q existir xq env.ts la pide, pero los tests NO la usan: se conectan a la base en memoria
    // asi los tests andan aunque no haya .env (ej en la compu del profe)
    env: {
      NODE_ENV: "test",
      MONGO_URI: "mongodb://los-tests-no-usan-esta-uri",
    },
    // la primera vez mongodb-memory-server descarga mongo y tarda, le doy mas tiempo q los 10s por defecto
    hookTimeout: 120_000,
  },
});
