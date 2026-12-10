// convierte un error de validacion de mongoose en una lista de mensajes para la persona
// lo usan el middleware de errores y los services q validan varias cosas a la vez (ej los lotes de una donacion)
import mongoose from "mongoose";

export function mensajesDeValidacion(error: mongoose.Error.ValidationError): string[] {
  // si un campo trae un valor del tipo equivocado (ej un texto donde va un numero) mongoose lo reporta
  // como CastError ADENTRO de la validacion, con un mensaje en ingles y datos internos: lo traduzco
  return Object.values(error.errors).map((e) =>
    e instanceof mongoose.Error.CastError ? `El valor de "${e.path}" no es válido` : e.message,
  );
}

// los errores de validacion de un documento (sin guardarlo), o [] si esta todo bien
// campos = validar solo esos (ej para no repetir el mismo error en dos campos q se cargan juntos)
export async function erroresDeValidacion(documento: mongoose.Document, campos?: string[]): Promise<string[]> {
  try {
    await documento.validate(campos);
    return [];
  } catch (error) {
    if (error instanceof mongoose.Error.ValidationError) return mensajesDeValidacion(error);
    throw error;
  }
}
