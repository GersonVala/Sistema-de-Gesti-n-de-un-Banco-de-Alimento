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
