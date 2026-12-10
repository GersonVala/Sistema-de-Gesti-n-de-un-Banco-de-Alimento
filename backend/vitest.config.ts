import { defineConfig } from "vitest/config";

// configuracion de vitest (el q corre los tests). lo lee solo cuando hago npm test
export default defineConfig({
  test: {
    // los tests son los archivos *.test.ts adentro de src, al lado del codigo q prueban (como dice el apunte)
    // y los de las migraciones, q son JS plano como las migraciones. terminan en .mjs y no en .js
    // xq migrate-mongo corre TODOS los .js de migrations/ y tomaria al test como si fuera una migracion
    include: ["src/**/*.test.ts", "migrations/**/*.test.mjs"],
    // este archivo corre antes de cada archivo de tests: prende la base en memoria
    setupFiles: ["src/test/setup.ts"],
    // variables de entorno SOLO para los tests
    // NODE_ENV test apaga el logger (asi no ensucia la consola ni los archivos de logs/)
    // MONGO_URI tiene q existir xq env.ts la pide, pero los tests NO la usan: se conectan a la base en memoria
    // asi los tests andan aunque no haya .env (ej en la compu del profe)
    env: {
      NODE_ENV: "test",
      MONGO_URI: "mongodb://los-tests-no-usan-esta-uri",
      // un secreto solo para firmar los tokens de los tests (el real esta en el .env y nunca se sube)
      JWT_SECRET: "secreto-solo-para-tests",
    },
    // la primera vez mongodb-memory-server descarga mongo y tarda, le doy mas tiempo q los 10s por defecto
    hookTimeout: 120_000,
    // coverage = q porcentaje del codigo se ejecuto durante los tests (se activa con npm run coverage)
    coverage: {
      // v8 es el motor de node: mide lo q corrio sin modificar el codigo
      provider: "v8",
      // text = tabla en la terminal, html = reporte navegable en coverage/index.html
      reporter: ["text", "html"],
      // mido todo src, asi un archivo sin tests cuenta como 0% (y no desaparece del reporte)
      include: ["src/**/*.ts"],
      exclude: [
        // los tests no se miden a si mismos
        "src/**/*.test.ts",
        "src/test/**",
        // index.ts solo conecta la base y hace app.listen: los tests usan la app directo con supertest
        // y nunca levantan el server. lo q hay adentro (conectar, el logger) se prueba por otro lado
        "src/index.ts",
      ],
      // umbral minimo: si baja de este % de statements, npm run coverage termina con error
      // la consigna pide 40%, pusimos 60% para exigirnos mas. funciona como un trinquete:
      // al cerrar cada fase lo subimos hasta donde estemos, nunca lo bajamos
      // fase 1 (auth) cerro en 81% -> 75. fase 2 (catalogos) cerro en 95% -> 90
      // (unos puntos abajo de lo medido para q una variacion chica no rompa todo)
      thresholds: {
        statements: 90,
      },
    },
  },
});
