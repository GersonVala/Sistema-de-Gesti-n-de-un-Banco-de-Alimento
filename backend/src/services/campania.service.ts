// la logica de campañas. el coordinador las ve y maneja todas
// el voluntario SOLO ve las suyas: no es un filtro opcional, la condicion sale del token
import { Types, type QueryFilter } from "mongoose";
import { Campania, ESTADO_CAMPANIA, type EstadoCampania, type ICampania } from "../models/campania.model.js";
import { ROL, Usuario } from "../models/usuario.model.js";
import type { DatosToken } from "./auth.service.js";
import { ErrorHttp } from "../utils/error-http.js";
import { hoyEnArgentina } from "../utils/fechas.js";
import { filtroDeLista } from "../utils/filtros.js";
import { regexDeBusqueda } from "../utils/busqueda.js";
import type { Paginacion } from "../utils/paginacion.js";

export interface DatosCampania {
  nombre?: unknown;
  descripcion?: unknown;
  lugar?: unknown;
  fechaInicio?: unknown;
  fechaFin?: unknown;
  voluntarios?: unknown;
}

export interface FiltrosCampanias {
  estado?: unknown;
  busqueda?: unknown;
}

// de los voluntarios solo se muestra nombre y email (la contraseña ya viene excluida por el schema)
const VOLUNTARIOS = { path: "voluntarios", select: "nombre email" };

// lo q puede ver quien pregunta: todo el coordinador, el voluntario solo donde esta asignado
function visiblesPara(usuario: DatosToken): QueryFilter<ICampania> {
  return usuario.rol === ROL.VOLUNTARIO ? { voluntarios: new Types.ObjectId(usuario.id) } : {};
}

// el estado pasado a fechas: hoy cae entre el inicio y el fin (los dos dias incluidos) = en curso
function condicionDeEstado(estado: EstadoCampania): QueryFilter<ICampania> {
  const hoy = hoyEnArgentina();
  if (estado === ESTADO_CAMPANIA.PROXIMA) return { fechaInicio: { $gt: hoy } };
  if (estado === ESTADO_CAMPANIA.FINALIZADA) return { fechaFin: { $lt: hoy } };
  return { fechaInicio: { $lte: hoy }, fechaFin: { $gte: hoy } };
}

// valida q sea una lista de ids de usuarios con rol VOLUNTARIO. saca los repetidos
async function validarVoluntarios(valor: unknown): Promise<Types.ObjectId[]> {
  if (valor === undefined) return [];
  if (!Array.isArray(valor) || valor.some((id) => typeof id !== "string" || !Types.ObjectId.isValid(id))) {
    throw new ErrorHttp(400, "Los voluntarios tienen que ser una lista de usuarios válidos");
  }
  const ids = [...new Set(valor as string[])].map((id) => new Types.ObjectId(id));
  const encontrados = await Usuario.countDocuments({ _id: { $in: ids }, rol: ROL.VOLUNTARIO });
  if (encontrados !== ids.length) {
    throw new ErrorHttp(400, "Hay voluntarios elegidos que no existen o no son voluntarios");
  }
  return ids;
}

export async function listar(usuario: DatosToken, filtros: FiltrosCampanias, { pagina, limite, salto }: Paginacion) {
  const condiciones: QueryFilter<ICampania> = { ...visiblesPara(usuario) };
  const estado = filtroDeLista(filtros.estado, Object.values(ESTADO_CAMPANIA), (v) => `El estado ${v} no existe`);
  if (estado) Object.assign(condiciones, condicionDeEstado(estado));
  const busqueda = regexDeBusqueda(filtros.busqueda);
  if (busqueda) condiciones.nombre = busqueda;

  const [campanias, total] = await Promise.all([
    // la q empieza mas tarde primero: las q vienen arriba, el historial abajo
    Campania.find(condiciones).sort({ fechaInicio: -1, _id: -1 }).skip(salto).limit(limite).populate(VOLUNTARIOS),
    Campania.countDocuments(condiciones),
  ]);
  return { campanias, total, pagina, limite };
}

// una ajena para el voluntario responde 404 igual q una q no existe: ni se entera de q esta
export async function obtener(usuario: DatosToken, id: string) {
  const campania = await Campania.findOne({ _id: id, ...visiblesPara(usuario) }).populate(VOLUNTARIOS);
  if (!campania) throw new ErrorHttp(404, "No existe la campaña");
  return campania;
}

export async function crear(datos: DatosCampania) {
  const voluntarios = await validarVoluntarios(datos.voluntarios);
  // el "as" es seguro: el schema valida cada campo al guardar
  const campania = await Campania.create({ ...datos, voluntarios } as Partial<ICampania>);
  return campania.populate(VOLUNTARIOS);
}

// PUT = reemplaza entera. set + save para q corran todas las validaciones (incluida la de las fechas)
export async function actualizar(usuario: DatosToken, id: string, datos: DatosCampania) {
  const campania = await obtener(usuario, id);
  const voluntarios = await validarVoluntarios(datos.voluntarios);
  campania.set({ ...datos, voluntarios });
  await campania.save();
  return campania.populate(VOLUNTARIOS);
}

export async function eliminar(usuario: DatosToken, id: string): Promise<void> {
  const campania = await obtener(usuario, id);
  await campania.deleteOne();
}
