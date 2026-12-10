// las variables de entorno del front, en un solo lugar (igual q config/env.ts del back)
// vite solo expone las q empiezan con VITE_ y las mete ADENTRO del javascript q descarga el navegador
// => cualquiera las puede leer: en el front NUNCA va nada secreto, solo la url del back

const API_URL = import.meta.env.VITE_API_URL;

// si falta, corto con un mensaje claro en vez de q todos los pedidos fallen sin saber por q
if (!API_URL) {
  throw new Error("Falta la variable de entorno VITE_API_URL en frontend/.env");
}

export const env = {
  API_URL,
} as const;
