// migracion: crea el primer coordinador del sistema
// hace falta xq el registro publico SOLO crea voluntarios: el coordinador inicial lo carga la fundacion
// los datos salen del .env (COORDINADOR_NOMBRE, COORDINADOR_EMAIL, COORDINADOR_PASSWORD),
// asi no queda ninguna contraseña escrita en el repo
//
// OJO: migrate-mongo usa el driver de mongo directo, NO mongoose
// => no corren las validaciones del schema ni el pre("save") q hashea la contraseña
// => aca hay q validar y hashear a mano, sino queda la contraseña en texto plano y el login no anda
import bcrypt from "bcrypt";

// las mismas vueltas q usa el modelo Usuario
const VUELTAS_BCRYPT = 10;
// la misma regla q el registro: al menos 8 caracteres, con letras y numeros
const CONTRASENIA_VALIDA = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/;

// lee una variable del .env y si falta corta con un mensaje claro (igual q env.ts del server)
function requerida(nombre) {
  const valor = process.env[nombre];
  if (!valor) {
    throw new Error(`Falta la variable de entorno ${nombre} en el .env`);
  }
  return valor;
}

// el email igual q lo guarda el modelo: sin espacios y en minuscula
function emailDelCoordinador() {
  return requerida("COORDINADOR_EMAIL").trim().toLowerCase();
}

/**
 * aplica la migracion: crea el coordinador si todavia no existe
 * @param db {import('mongodb').Db}
 */
export const up = async (db) => {
  const nombre = requerida("COORDINADOR_NOMBRE").trim();
  const email = emailDelCoordinador();
  const password = requerida("COORDINADOR_PASSWORD");

  if (!CONTRASENIA_VALIDA.test(password)) {
    throw new Error("COORDINADOR_PASSWORD tiene que tener al menos 8 caracteres, con letras y números");
  }

  const usuarios = db.collection("usuarios");

  // si ya hay un usuario con ese email no hago nada (no piso a nadie)
  if (await usuarios.findOne({ email })) {
    console.log(`Ya existe un usuario con el email ${email}, no se crea otro`);
    return;
  }

  // createdAt y updatedAt a mano: los pone mongoose con timestamps, pero aca no hay mongoose
  const ahora = new Date();
  await usuarios.insertOne({
    nombre,
    email,
    password: await bcrypt.hash(password, VUELTAS_BCRYPT),
    rol: "COORDINADOR",
    createdAt: ahora,
    updatedAt: ahora,
  });
};

/**
 * deshace la migracion: borra el coordinador q creo (solo si es coordinador, por las dudas)
 * @param db {import('mongodb').Db}
 */
export const down = async (db) => {
  await db.collection("usuarios").deleteOne({ email: emailDelCoordinador(), rol: "COORDINADOR" });
};
