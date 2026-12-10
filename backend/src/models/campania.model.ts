// una campaña de recoleccion: donde, cuando y q voluntarios participan
// el estado (proxima, en curso, finalizada) NO se guarda: se calcula con las fechas, asi nunca queda desactualizado
import { Schema, model, type Types } from "mongoose";

export interface ICampania {
  nombre: string;
  descripcion?: string;
  lugar: string;
  fechaInicio: Date;
  fechaFin: Date;
  voluntarios: Types.ObjectId[];
}

export const ESTADO_CAMPANIA = {
  PROXIMA: "PROXIMA",
  EN_CURSO: "EN_CURSO",
  FINALIZADA: "FINALIZADA",
} as const;

export type EstadoCampania = (typeof ESTADO_CAMPANIA)[keyof typeof ESTADO_CAMPANIA];

const campaniaSchema = new Schema<ICampania>(
  {
    nombre: { type: String, required: [true, "El nombre es obligatorio"], trim: true },
    descripcion: { type: String, trim: true },
    lugar: { type: String, required: [true, "El lugar es obligatorio"], trim: true },
    // fechas de calendario (00:00 UTC), igual q ingreso y vencimiento
    fechaInicio: { type: Date, required: [true, "La fecha de inicio es obligatoria"] },
    fechaFin: {
      type: Date,
      required: [true, "La fecha de fin es obligatoria"],
      // puede durar un solo dia (fin = inicio), pero no terminar antes de empezar
      validate: {
        // "this" es el documento (al guardar) o la consulta (en un update): los dos tienen get()
        validator: function (this: { get(campo: string): unknown }, fin: Date) {
          const inicio = this.get("fechaInicio") as Date | undefined;
          return !inicio || fin >= inicio;
        },
        message: "La fecha de fin no puede ser anterior a la de inicio",
      },
    },
    voluntarios: [{ type: Schema.Types.ObjectId, ref: "Usuario" }],
  },
  { timestamps: true },
);

export const Campania = model<ICampania>("Campania", campaniaSchema);
