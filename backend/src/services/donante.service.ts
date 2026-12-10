// la logica de donantes: listar con filtros, buscar uno, crear, editar y borrar
// no sabe nada de HTTP (ni req ni res): recibe datos, devuelve datos o tira ErrorHttp
import type { QueryFilter } from "mongoose";
import { Donante, TIPO_DONANTE, type IDonante, type TipoDonante } from "../models/donante.model.js";
import { Donacion } from "../models/donacion.model.js";
import { ErrorHttp } from "../utils/error-http.js";
import { regexDeBusqueda } from "../utils/busqueda.js";
import type { Paginacion } from "../utils/paginacion.js";

// los filtros vienen del query string: pueden ser cualquier cosa, por eso unknown
export interface FiltrosDonantes {
  tipo?: unknown;
  busqueda?: unknown;
}

// lo q se puede cargar o editar de un donante (lo arma el controller eligiendo campo por campo)
export interface DatosDonante {
  nombre?: unknown;
  tipo?: unknown;
  email?: unknown;
  telefono?: unknown;
}

// para ordenar "como una persona": locale es = reglas del español, strength 1 = ignora mayusculas y tildes
// (sin esto mongo ordena por codigo de caracter: "Zapata" antes q "ana" y "Ángela" al final de todo)
const ORDEN_ALFABETICO = { locale: "es", strength: 1 } as const;

export async function listar(filtros: FiltrosDonantes, { pagina, limite, salto }: Paginacion) {
  // QueryFilter = el tipo de las condiciones de un find. arranca vacio = todos
  const condiciones: QueryFilter<IDonante> = {};

  if (filtros.tipo !== undefined && filtros.tipo !== "") {
    if (typeof filtros.tipo !== "string" || !Object.values(TIPO_DONANTE).includes(filtros.tipo as TipoDonante)) {
      throw new ErrorHttp(400, `El tipo ${String(filtros.tipo)} no existe`);
    }
    condiciones.tipo = filtros.tipo as TipoDonante;
  }

  const busqueda = regexDeBusqueda(filtros.busqueda);
  if (busqueda) condiciones.nombre = busqueda;

  // las dos consultas a la vez (no una despues de la otra): la pagina pedida y el total con los mismos filtros
  // el total lo necesita el front para saber cuantas paginas hay
  const [donantes, total] = await Promise.all([
    Donante.find(condiciones).collation(ORDEN_ALFABETICO).sort({ nombre: 1 }).skip(salto).limit(limite),
    Donante.countDocuments(condiciones),
  ]);

  return { donantes, total, pagina, limite };
}

// si el id no tiene formato de ObjectId, mongoose tira CastError y el middleware responde 400
export async function obtener(id: string) {
  const donante = await Donante.findById(id);
  if (!donante) throw new ErrorHttp(404, "No existe el donante");
  return donante;
}

// las validaciones (obligatorios, tipo, email, telefono) las hace el schema: si falla, el middleware responde 400
// el "as" es seguro: TS no puede saber q hay en el body, pero el schema valida cada campo al guardar
export async function crear(datos: DatosDonante) {
  return Donante.create(datos as Partial<IDonante>);
}

// PUT = reemplaza el donante entero: lo q no viene queda vacio (ej si no manda email, se borra el email)
// uso set + save (y no findByIdAndUpdate) xq save corre TODAS las validaciones del schema
export async function actualizar(id: string, datos: DatosDonante) {
  const donante = await obtener(id);
  donante.set(datos);
  return donante.save();
}

export async function eliminar(id: string): Promise<void> {
  const donante = await obtener(id);
  // si tiene donaciones no lo dejo borrar: quedarian donaciones apuntando a un donante q no existe
  // 409 Conflict = el pedido es valido pero choca con el estado actual de los datos
  if (await Donacion.exists({ donante: donante._id })) {
    throw new ErrorHttp(409, "No se puede borrar el donante porque tiene donaciones registradas");
  }
  await donante.deleteOne();
}
