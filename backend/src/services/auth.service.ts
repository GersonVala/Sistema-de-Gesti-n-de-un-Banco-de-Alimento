// el service tiene la LOGICA de autenticacion (las reglas del negocio)
// no sabe nada de express (ni req ni res): recibe datos y devuelve datos o tira un ErrorHttp
// asi el controller queda cortito y esta logica se puede probar y reusar sin HTTP
import jwt, { type SignOptions } from "jsonwebtoken";
import { env } from "../config/env.js";
import { ROL, Usuario, type Rol } from "../models/usuario.model.js";
import { ESTADO_SOLICITUD, SolicitudRestablecimiento } from "../models/solicitud-restablecimiento.model.js";
import { ErrorHttp } from "../utils/error-http.js";

// lo q se manda al front de un usuario: NUNCA la contraseña (ni siquiera el hash)
export interface UsuarioPublico {
  _id: string;
  nombre: string;
  email: string;
  rol: Rol;
}

// lo q va adentro del token: el id para saber quien es y el rol para los permisos
export interface DatosToken {
  id: string;
  rol: Rol;
}

// arma el usuario publico a partir del documento de mongo, eligiendo campo por campo
// (mas seguro q borrar la password: si mañana agrego un campo privado, no se filtra solo)
export function aUsuarioPublico(usuario: { _id: unknown; nombre: string; email: string; rol: Rol }): UsuarioPublico {
  return { _id: String(usuario._id), nombre: usuario.nombre, email: usuario.email, rol: usuario.rol };
}

// tiene q tener al menos una letra y un numero (la misma regla q el formulario del front)
// (?=.*[A-Za-z]) = "en algun lado hay una letra", (?=.*\d) = "en algun lado hay un numero"
const LETRA_Y_NUMERO = /^(?=.*[A-Za-z])(?=.*\d).+$/;

// lo q se necesita para registrarse. el rol NO esta: no lo elige el cliente
export interface DatosRegistro {
  nombre: string;
  email: string;
  password: string;
}

// registro publico: SIEMPRE crea VOLUNTARIO, el rol no se lee de lo q manda el cliente
// (si lo leyera, cualquiera se registraria como coordinador desde postman)
// si algun dato viene con otro tipo (ej un objeto en vez de texto), mongoose lo rechaza al validar -> 400
// la regla de letra y numero va aca y no en el modelo: el modelo ve el hash, no la contraseña real
// (la usan el registro y el alta de usuarios del coordinador)
export function exigirLetraYNumero(password: unknown): void {
  if (typeof password === "string" && !LETRA_Y_NUMERO.test(password)) {
    throw new ErrorHttp(400, "La contraseña tiene que tener al menos una letra y un número");
  }
}

export async function registrar(datos: DatosRegistro): Promise<UsuarioPublico> {
  exigirLetraYNumero(datos.password);

  // el resto de las validaciones (obligatorios, formato de email, largo) las hace el modelo
  // y si el email ya existe, mongo tira el error 11000 -> el middleware responde 409
  const usuario = await Usuario.create({
    nombre: datos.nombre,
    email: datos.email,
    password: datos.password,
    rol: ROL.VOLUNTARIO,
  });
  return aUsuarioPublico(usuario);
}

// login: si los datos estan bien devuelve el token y el usuario
export async function iniciarSesion(
  email: unknown,
  password: unknown,
): Promise<{ token: string; usuario: UsuarioPublico }> {
  // tienen q ser texto. si alguien manda un objeto como { "$gt": "" } y lo paso directo al findOne,
  // mongo lo toma como un operador y encuentra al primer usuario: eso es una inyeccion NoSQL
  if (typeof email !== "string" || typeof password !== "string") {
    throw new ErrorHttp(400, "El email y la contraseña son obligatorios");
  }

  // el email se guarda en minuscula y sin espacios, asi q lo busco igual
  // select("+password") xq en el modelo tiene select:false y sin esto no viene
  const usuario = await Usuario.findOne({ email: email.trim().toLowerCase() }).select("+password");

  // mismo error si no existe el email o si la contraseña esta mal:
  // si fueran mensajes distintos, se podria averiguar q emails estan registrados
  if (!usuario || !(await usuario.compararPassword(password))) {
    throw new ErrorHttp(401, "Credenciales inválidas");
  }

  const datosToken: DatosToken = { id: String(usuario._id), rol: usuario.rol };
  // sign firma el token con el secreto: si alguien lo modifica (ej se cambia el rol), la firma no coincide
  // el "as" es xq jsonwebtoken espera un formato como "8h" o "30m" y el .env es un texto cualquiera
  // (NonNullable = el tipo sin undefined, xq aca siempre hay un valor: env pone "8h" si falta)
  const token = jwt.sign(datosToken, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN as NonNullable<SignOptions["expiresIn"]>,
  });

  return { token, usuario: aUsuarioPublico(usuario) };
}

// revisa q el token sea nuestro (firma), q no haya vencido y q tenga id y rol adentro
// si algo falla tira 401. lo usa el middleware requireAuth
export function verificarToken(token: string): DatosToken {
  let datos: unknown;
  try {
    // algorithms: solo acepto HS256 (el q usa sign por defecto). sin esto, un token podria
    // decir "alg: none" (sin firma) y algunas librerias lo aceptaban: asi no hay sorpresas
    datos = jwt.verify(token, env.JWT_SECRET, { algorithms: ["HS256"] });
  } catch (error) {
    // jwt.verify tira TokenExpiredError si vencio, y otro error si la firma no coincide o esta roto
    if (error instanceof jwt.TokenExpiredError) {
      throw new ErrorHttp(401, "Tu sesión venció, ingresá de nuevo");
    }
    throw new ErrorHttp(401, "Token inválido");
  }

  // la firma esta bien, pero igual reviso q adentro venga lo q espero (id texto y un rol q exista)
  if (
    typeof datos !== "object" ||
    datos === null ||
    !("id" in datos) ||
    !("rol" in datos) ||
    typeof datos.id !== "string" ||
    !Object.values(ROL).includes(datos.rol as Rol)
  ) {
    throw new ErrorHttp(401, "Token inválido");
  }
  return { id: datos.id, rol: datos.rol as Rol };
}

// el usuario logueado, buscado en la base con el id del token
// lo busco en la base (y no uso solo el token) xq pudo cambiar el nombre o haberse borrado
export async function obtenerUsuario(id: string): Promise<UsuarioPublico> {
  const usuario = await Usuario.findById(id);
  if (!usuario) {
    throw new ErrorHttp(401, "El usuario ya no existe");
  }
  return aUsuarioPublico(usuario);
}

// "olvide mi contraseña": si el email es de un usuario, deja una solicitud para q la resuelva un coordinador
// no devuelve nada a proposito: el controller responde lo mismo exista o no el email
// (si respondiera distinto, cualquiera podria averiguar q emails estan registrados)
export async function solicitarRestablecimiento(email: unknown): Promise<void> {
  // mismo control q el login: si no es texto, no lo paso a la consulta (inyeccion NoSQL)
  if (typeof email !== "string" || email.trim() === "") {
    throw new ErrorHttp(400, "El email es obligatorio");
  }

  const usuario = await Usuario.findOne({ email: email.trim().toLowerCase() });
  if (!usuario) return;

  // si ya tiene una pendiente no creo otra: al coordinador le alcanza con ver una
  const yaPendiente = await SolicitudRestablecimiento.exists({ usuario: usuario._id, estado: ESTADO_SOLICITUD.PENDIENTE });
  if (yaPendiente) return;

  await SolicitudRestablecimiento.create({ usuario: usuario._id });
}
