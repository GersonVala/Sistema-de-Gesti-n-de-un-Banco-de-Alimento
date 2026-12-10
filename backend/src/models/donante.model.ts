import { Schema, model } from "mongoose";

// tipos de donante q pide la consigna (empresa o particular), mismo patron q ROL en usuario
export const TIPO_DONANTE = {
  EMPRESA: "EMPRESA",
  PARTICULAR: "PARTICULAR",
} as const;

// queda "EMPRESA" | "PARTICULAR"
export type TipoDonante = (typeof TIPO_DONANTE)[keyof typeof TIPO_DONANTE];

// el ? despues del nombre significa q es opcional, puede no venir
export interface IDonante {
  nombre: string;
  tipo: TipoDonante;
  email?: string;
  telefono?: string;
}

// [valor, "mensaje"] = la regla y el mensaje en español q devuelve la api si no se cumple
const donanteSchema = new Schema<IDonante>(
  {
    nombre: {
      type: String,
      required: [true, "El nombre es obligatorio"],
      trim: true,
      maxlength: [100, "El nombre puede tener hasta 100 caracteres"],
    },
    // {VALUE} lo reemplaza mongoose por lo q vino (ej "El tipo ONG no existe")
    tipo: {
      type: String,
      enum: { values: Object.values(TIPO_DONANTE), message: "El tipo {VALUE} no existe" },
      required: [true, "El tipo es obligatorio"],
    },
    // email y telefono no tienen required xq son opcionales (coincide con el ? de la interface)
    // match solo se valida si viene un valor: si no viene, no se queja
    email: { type: String, lowercase: true, trim: true, match: [/^\S+@\S+\.\S+$/, "El email no es válido"] },
    // numeros, espacios, guiones, parentesis y el + de los internacionales. entre 6 y 20 caracteres
    telefono: { type: String, trim: true, match: [/^[\d\s()+-]{6,20}$/, "El teléfono no es válido"] },
  },
  { timestamps: true },
);

export const Donante = model<IDonante>("Donante", donanteSchema);
