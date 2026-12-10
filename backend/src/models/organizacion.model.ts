import { Schema, model } from "mongoose";

// las organizaciones q reciben las entregas (comedores, merenderos, etc)
export interface IOrganizacion {
  nombre: string;
  direccion: string;
  telefono?: string;
  personasAsistidas: number;
}

// [valor, "mensaje"] = la regla y el mensaje en español q devuelve la api si no se cumple
const organizacionSchema = new Schema<IOrganizacion>(
  {
    nombre: {
      type: String,
      required: [true, "El nombre es obligatorio"],
      trim: true,
      maxlength: [100, "El nombre puede tener hasta 100 caracteres"],
    },
    direccion: {
      type: String,
      required: [true, "La dirección es obligatoria"],
      trim: true,
      maxlength: [150, "La dirección puede tener hasta 150 caracteres"],
    },
    // misma regla q el telefono del donante. opcional: match solo se valida si viene un valor
    telefono: { type: String, trim: true, match: [/^[\d\s()+-]{6,20}$/, "El teléfono no es válido"] },
    // cuantas personas asiste, lo pide la consigna. min 1 xq si asiste 0 no tiene sentido
    personasAsistidas: {
      type: Number,
      required: [true, "La cantidad de personas asistidas es obligatoria"],
      min: [1, "Tiene que asistir al menos a 1 persona"],
      // validacion propia: son personas, no puede ser 12.5
      validate: {
        validator: Number.isInteger,
        message: "La cantidad de personas asistidas tiene que ser un número entero",
      },
    },
  },
  { timestamps: true },
);

// el 3er parametro es el nombre de la coleccion en mongo. sin el, mongoose pluraliza en ingles
// y la llamaba "organizacions" (le agrega una s)
export const Organizacion = model<IOrganizacion>("Organizacion", organizacionSchema, "organizaciones");
