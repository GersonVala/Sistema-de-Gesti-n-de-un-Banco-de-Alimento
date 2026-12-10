// traigo Schema y model de mongoose, con esto armo todo el modelo
// Model es el tipo del modelo, lo uso para decirle a TS q el usuario tiene metodos propios
import { Schema, model, type Model } from "mongoose";
// bcrypt es la libreria para hashear contraseñas (la q usa el apunte del profe)
import bcrypt from "bcrypt";

// los roles q puede tener un usuario
// el "as const" hace q no se puedan modificar y q TS los tome como valores fijos y no como un string cualquiera
export const ROL = {
  COORDINADOR: "COORDINADOR",
  VOLUNTARIO: "VOLUNTARIO",
} as const;

// saca el tipo a partir del objeto ROL, queda "COORDINADOR" | "VOLUNTARIO"
// asi no escribo los roles 2 veces, si agrego uno arriba se actualiza solo
export type Rol = (typeof ROL)[keyof typeof ROL];

// la interface es el "plano" de un usuario, solo sirve para TS mientras programo (cuando corre desaparece)
export interface IUsuario {
  nombre: string;
  email: string;
  password: string;
  rol: Rol;
}

// los metodos q tiene cada usuario (se llaman sobre un usuario ya traido de la base: usuario.compararPassword(...))
interface IUsuarioMetodos {
  compararPassword(texto: string): Promise<boolean>;
}

// el tipo del modelo: Model<datos, helpers de query (no uso, por eso {}), metodos>
type UsuarioModel = Model<IUsuario, {}, IUsuarioMetodos>;

// cuantas "vueltas" hace bcrypt al hashear. 10 es el valor tipico:
// mas alto = mas seguro pero mas lento (cada +1 tarda el doble). con 10 tarda unos milisegundos
const VUELTAS_BCRYPT = 10;

// el schema es lo q usa mongoose para validar cuando guardo en la base (este si funciona en ejecucion)
// String con mayuscula es el de JS, string con minuscula es el tipo de TS, no es lo mismo
// [valor, "mensaje"] = la regla y el mensaje en español q se muestra si no se cumple
const usuarioSchema = new Schema<IUsuario, UsuarioModel, IUsuarioMetodos>(
  {
    // required = obligatorio, trim = saca espacios del principio y el final
    nombre: { type: String, required: [true, "El nombre es obligatorio"], trim: true },
    // unique no es validacion de mongoose, crea un indice en mongo y si se repite tira error E11000
    // (ese error lo traduce el middleware de errores a un 409)
    // lowercase lo pasa todo a minuscula
    // match = tiene q cumplir la expresion regular: algo@algo.algo, sin espacios
    email: {
      type: String,
      required: [true, "El email es obligatorio"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, "El email no es válido"],
    },
    // select false: la pass no viene cuando hago un find, para el login la pido con .select("+password")
    // minlength se valida ANTES de hashear (mongoose valida primero y despues corre el pre save)
    password: {
      type: String,
      required: [true, "La contraseña es obligatoria"],
      minlength: [8, "La contraseña tiene que tener al menos 8 caracteres"],
      select: false,
    },
    // enum: solo deja guardar los valores de ROL. Object.values(ROL) da ["COORDINADOR", "VOLUNTARIO"]
    // {VALUE} lo reemplaza mongoose por el valor q vino (ej "El rol ADMIN no existe")
    rol: {
      type: String,
      enum: { values: Object.values(ROL), message: "El rol {VALUE} no existe" },
      required: [true, "El rol es obligatorio"],
    },
  },
  // timestamps agrega createdAt y updatedAt solo
  { timestamps: true },
);

// pre("save") = funcion q mongoose corre JUSTO ANTES de guardar (en create y en save)
// aca cambio la contraseña por su hash, asi en la base nunca queda la contraseña real
// es "function" y no flecha xq necesito el this = el usuario q se esta guardando
usuarioSchema.pre("save", async function () {
  // si la contraseña no cambio (ej solo edite el nombre) no hago nada:
  // sino hashearia el hash y la persona no podria entrar nunca mas
  if (!this.isModified("password")) return;
  this.password = await bcrypt.hash(this.password, VUELTAS_BCRYPT);
});

// compara lo q escribio la persona con el hash guardado
// no se "desencripta" nada: bcrypt hashea el texto con la misma sal y se fija si da igual
// OJO: el usuario tiene q venir con .select("+password"), sino this.password es undefined
usuarioSchema.method("compararPassword", async function (texto: string): Promise<boolean> {
  return bcrypt.compare(texto, this.password);
});

// el modelo, con esto hago Usuario.find(), Usuario.create(), etc
// mongoose crea la coleccion "usuarios" (lo pasa a minuscula y le agrega la s)
export const Usuario = model<IUsuario, UsuarioModel>("Usuario", usuarioSchema);
