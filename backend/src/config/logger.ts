// winston es la libreria para los logs: en vez de console.log, todo pasa por el logger
// la ventaja: el mismo mensaje puede ir a la consola Y a un archivo, con fecha y nivel
import winston from "winston";
import { env } from "./env.js";

// desarmo winston.format para no escribir "winston.format." en cada linea
const { combine, timestamp, errors, printf, colorize } = winston.format;

// como se ve cada linea: "2026-12-09 23:10:00 [error] mensaje"
// si el log trae un error con stack (la lista de archivos y lineas donde exploto), lo agrego abajo
const formatoLinea = printf(({ timestamp, level, message, stack }) => {
  const detalle = stack ? `\n${stack}` : "";
  return `${timestamp} [${level}] ${message}${detalle}`;
});

// en los tests (NODE_ENV=test) el logger queda mudo: no escribe en la consola ni en los archivos
// sino cada test q prueba un error ensuciaria la salida de vitest y llenaria logs/ de errores falsos
const enTests = env.NODE_ENV === "test";

// los 2 archivos de log. en los tests el array queda vacio, asi ni se crean los archivos
// (crear un transport File ya crea el archivo, por eso no alcanza con silent)
const archivos = enTests ? [] : [
  // el archivo de errores: SOLO level error. esto es el "log en archivos de texto" q pide la consigna
  // handleExceptions y handleRejections: si algo explota sin q nadie lo agarre (un throw suelto o una promesa
  // rechazada sin catch), winston lo anota aca antes de q se caiga el server
  new winston.transports.File({
    filename: "logs/errores.log",
    level: "error",
    handleExceptions: true,
    handleRejections: true,
  }),
  // el archivo con todo (info, warn y error), para ver la historia de lo q fue pasando
  new winston.transports.File({ filename: "logs/app.log" }),
];

// niveles de winston, de mas grave a menos: error, warn, info, http, verbose, debug, silly
// level "info" = muestra info, warn y error (lo de abajo, como debug, no)
export const logger = winston.createLogger({
  level: "info",
  silent: enTests,
  // errors({ stack: true }) hace q si le paso un Error, guarde tambien el stack
  format: combine(timestamp({ format: "YYYY-MM-DD HH:mm:ss" }), errors({ stack: true }), formatoLinea),
  // transports = a donde va cada log
  transports: [
    // 1) la consola, con colores para leerla rapido mientras programo
    new winston.transports.Console({
      format: combine(colorize(), timestamp({ format: "YYYY-MM-DD HH:mm:ss" }), errors({ stack: true }), formatoLinea),
    }),
    // 2) los archivos. los ... "desparraman" el array adentro de este (en los tests esta vacio)
    ...archivos,
  ],
});
