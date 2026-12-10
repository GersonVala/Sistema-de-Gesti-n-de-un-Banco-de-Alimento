// la instancia de axios q usan TODOS los services para hablar con el back (patron del apunte de React)
// se configura una sola vez: la url base y los interceptors
import axios from "axios";
import { env } from "../configs/env";
import { borrarToken, obtenerToken } from "./token";

// el nombre del evento q se dispara cuando la sesion vence (lo escucha el contexto de auth y manda al login)
export const EVENTO_SESION_VENCIDA = "sesion-vencida";

// create arma una copia de axios con su propia configuracion
// con baseURL, los services hacen api.get("/donantes") y no "http://localhost:3000/api/donantes"
export const api = axios.create({
  baseURL: env.API_URL,
});

// interceptor de PEDIDOS: corre antes de cada pedido q sale
// si hay token, le agrega el header Authorization: Bearer <token> (asi ningun service se tiene q acordar)
api.interceptors.request.use((config) => {
  const token = obtenerToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// interceptor de RESPUESTAS: el 1er parametro es para las q salen bien (las dejo pasar como estan)
// el 2do es para los errores
api.interceptors.response.use(
  (respuesta) => respuesta,
  (error: unknown) => {
    // 401 CON token guardado = el token vencio o no sirve: la sesion se termino
    // (si NO habia token, el 401 es el de "Credenciales inválidas" del login, eso lo muestra la pantalla)
    if (axios.isAxiosError(error) && error.response?.status === 401 && obtenerToken()) {
      borrarToken();
      // aviso con un evento del navegador. api.ts no puede navegar (no es un componente de react),
      // asi q avisa y el contexto de auth (q si puede usar el router) manda al login
      window.dispatchEvent(new Event(EVENTO_SESION_VENCIDA));
    }
    // el error sigue su camino: el q hizo el pedido se entera igual y puede mostrar un mensaje
    return Promise.reject(error);
  },
);
