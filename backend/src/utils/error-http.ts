// un error q ya sabe con q codigo HTTP responder
// los services lo usan para cortar cuando algo no se puede hacer, ej:
//   throw new ErrorHttp(404, "Donante no encontrado")
// y el middleware de errores responde 404 con ese mensaje, sin q el controller tenga q hacer nada
// "extends Error" = hereda todo lo de un Error comun (message, stack) y le agrego el status
export class ErrorHttp extends Error {
  // readonly = se asigna al crearlo y despues no se puede cambiar
  readonly status: number;
  // opcional: una lista de problemas puntuales (ej uno por cada lote mal cargado)
  // el middleware la manda como "detalles", igual q los errores de validacion de mongoose
  readonly detalles: string[] | undefined;

  constructor(status: number, mensaje: string, detalles?: string[]) {
    // super llama al constructor de Error, q es el q guarda el mensaje
    super(mensaje);
    this.name = "ErrorHttp";
    this.status = status;
    this.detalles = detalles;
  }
}
