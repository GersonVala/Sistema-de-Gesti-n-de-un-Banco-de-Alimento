// configuracion de migrate-mongo (el q corre las migraciones de datos con npm run migrar)
// es JS plano y no TS xq migrate-mongo lo lee directo, sin pasar por tsx
// "dotenv/config" carga el .env: asi la url de la base sale de MONGO_URI, la misma q usa el server
import "dotenv/config";
// el mismo arreglo q en src/config/db.ts: en windows node a veces no resuelve el DNS de atlas
// (querySrv ECONNREFUSED) y migrate-mongo se conecta con su propio driver, asi q hace falta aca tambien
import { setServers } from "node:dns";

setServers(["1.1.1.1", "8.8.8.8"]);

if (!process.env.MONGO_URI) {
  throw new Error("Falta la variable de entorno MONGO_URI en el .env");
}

const config = {
  mongodb: {
    // el nombre de la base sale de la url (el /banco-alimentos antes del ?)
    url: process.env.MONGO_URI,
    options: {},
  },
  // la carpeta con las migraciones. cada archivo tiene up (aplicar) y down (deshacer)
  migrationsDir: "migrations",
  // en esta coleccion de mongo anota q migraciones ya corrio, asi no repite ninguna
  changelogCollectionName: "changelog",
  // evita q 2 personas corran migraciones al mismo tiempo
  lockCollectionName: "changelog_lock",
  lockTtl: 0,
  migrationFileExtension: ".js",
  useFileHash: false,
  // esm = import/export (como el resto del back, q tiene "type": "module" en el package.json)
  moduleSystem: "esm",
};

export default config;
