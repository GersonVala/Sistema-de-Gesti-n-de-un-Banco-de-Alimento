// "type Types" se importa asi xq solo lo uso como tipo, no como valor (lo pide verbatimModuleSyntax)
import { Schema, model, type Types } from "mongoose";
import { hoyEnArgentina } from "../utils/fechas.js";

// la donacion es solo la "cabecera": quien dono y cuando
// los productos con cantidad y vencimiento van en Lote (cada lote apunta a su donacion)
export interface IDonacion {
  // Types.ObjectId = el id de otro documento, aca el del donante
  donante: Types.ObjectId;
  fechaIngreso: Date;
  // opcional: la colecta en la q se recibio (muchas donaciones llegan fuera de una campaña)
  campania?: Types.ObjectId;
}

const donacionSchema = new Schema<IDonacion>(
  {
    // ref: "Donante" le dice a mongoose a q modelo apunta este id (despues sirve para el populate)
    // es la flecha del UML, el id se guarda en este lado
    donante: { type: Schema.Types.ObjectId, ref: "Donante", required: [true, "El donante es obligatorio"] },
    // si no le paso fecha pone la de hoy (el "hoy" de Argentina, no el del servidor)
    // se guarda solo el dia (a las 00:00 UTC): no importa la hora en q llego la donacion
    fechaIngreso: {
      type: Date,
      required: [true, "La fecha de ingreso es obligatoria"],
      default: hoyEnArgentina,
      validate: { validator: (fecha: Date) => fecha <= hoyEnArgentina(), message: "La fecha de ingreso no puede ser futura" },
    },
    // sin required: es la flecha 0..1 del UML hacia Campania
    campania: { type: Schema.Types.ObjectId, ref: "Campania" },
  },
  { timestamps: true },
);

// el 3er parametro es el nombre de la coleccion: sin eso mongoose pluraliza en ingles y queda "donacions"
export const Donacion = model<IDonacion>("Donacion", donacionSchema, "donaciones");
