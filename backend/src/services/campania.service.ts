// la logica de campañas. el coordinador las ve y maneja todas
// el voluntario SOLO ve las suyas: no es un filtro opcional, la condicion sale del token
import { Types, type QueryFilter } from "mongoose";
import { Campania, ESTADO_CAMPANIA, type EstadoCampania, type ICampania } from "../models/campania.model.js";
import { Donacion } from "../models/donacion.model.js";
import { ROL, Usuario } from "../models/usuario.model.js";
import type { DatosToken } from "./auth.service.js";
import { ErrorHttp } from "../utils/error-http.js";
import { fechaDeCalendario, hoyEnArgentina } from "../utils/fechas.js";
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
  // ?fecha=AAAA-MM-DD: las q estan activas ese dia (para elegir la campaña al registrar una donacion)
  fecha?: unknown;
}

// de los voluntarios solo se muestra nombre y email (la contraseña ya viene excluida por el schema)
const VOLUNTARIOS = { path: "voluntarios", select: "nombre email" };

// lo q puede ver quien pregunta: todo el coordinador, el voluntario solo donde esta asignado
// la usa tambien donaciones: el voluntario solo puede cargar donaciones en SUS campañas
export function visiblesPara(usuario: DatosToken): QueryFilter<ICampania> {
  return usuario.rol === ROL.VOLUNTARIO ? { voluntarios: new Types.ObjectId(usuario.id) } : {};
}

// activa un dia = ese dia cae entre el inicio y el fin (los dos incluidos)
function activaEl(fecha: Date): QueryFilter<ICampania> {
  return { fechaInicio: { $lte: fecha }, fechaFin: { $gte: fecha } };
}

// el estado pasado a fechas: en curso = activa hoy
function condicionDeEstado(estado: EstadoCampania): QueryFilter<ICampania> {
  const hoy = hoyEnArgentina();
  if (estado === ESTADO_CAMPANIA.PROXIMA) return { fechaInicio: { $gt: hoy } };
  if (estado === ESTADO_CAMPANIA.FINALIZADA) return { fechaFin: { $lt: hoy } };
  return activaEl(hoy);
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
  // el estado y la fecha tocan los mismos campos (fechaInicio y fechaFin): van en un $and para no pisarse
  const fechas: QueryFilter<ICampania>[] = [];
  const estado = filtroDeLista(filtros.estado, Object.values(ESTADO_CAMPANIA), (v) => `El estado ${v} no existe`);
  if (estado) fechas.push(condicionDeEstado(estado));
  const fecha = fechaDeCalendario(filtros.fecha, "elegida");
  if (fecha) fechas.push(activaEl(fecha));

  const condiciones: QueryFilter<ICampania> = { ...visiblesPara(usuario), ...(fechas.length && { $and: fechas }) };
  const busqueda = regexDeBusqueda(filtros.busqueda);
  if (busqueda) condiciones.nombre = busqueda;

  const [campanias, total] = await Promise.all([
    // la q empieza mas tarde primero: las q vienen arriba, el historial abajo
    Campania.find(condiciones).sort({ fechaInicio: -1, _id: -1 }).skip(salto).limit(limite).populate(VOLUNTARIOS),
    Campania.countDocuments(condiciones),
  ]);

  // cuantas donaciones recibio cada campaña de la pagina, en UNA consulta agrupada (no una por campaña)
  const conteos = await Donacion.aggregate<{ _id: Types.ObjectId; cantidad: number }>([
    { $match: { campania: { $in: campanias.map((c) => c._id) } } },
    { $group: { _id: "$campania", cantidad: { $sum: 1 } } },
  ]);
  const porCampania = new Map(conteos.map((c) => [c._id.toString(), c.cantidad]));

  return {
    campanias: campanias.map((c) => ({ ...c.toObject(), cantidadDonaciones: porCampania.get(c.id) ?? 0 })),
    total,
    pagina,
    limite,
  };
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
  // si recibio donaciones no la dejo borrar: quedarian donaciones apuntando a una campaña q no existe
  if (await Donacion.exists({ campania: campania._id })) {
    throw new ErrorHttp(409, "No se puede borrar la campaña porque tiene donaciones registradas");
  }
  await campania.deleteOne();
}
