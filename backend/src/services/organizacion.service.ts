// la logica de organizaciones: mismo patron q donante.service (listar paginado, buscar, crear, editar, borrar)
import type { QueryFilter } from "mongoose";
import { Organizacion, type IOrganizacion } from "../models/organizacion.model.js";
import { Entrega } from "../models/entrega.model.js";
import { ErrorHttp } from "../utils/error-http.js";
import { regexDeBusqueda } from "../utils/busqueda.js";
import { ORDEN_ALFABETICO } from "../utils/orden.js";
import type { Paginacion } from "../utils/paginacion.js";

// lo q se puede cargar o editar (lo arma el controller eligiendo campo por campo)
export interface DatosOrganizacion {
  nombre?: unknown;
  direccion?: unknown;
  telefono?: unknown;
  personasAsistidas?: unknown;
}

export async function listar(busquedaTexto: unknown, { pagina, limite, salto }: Paginacion) {
  const condiciones: QueryFilter<IOrganizacion> = {};
  const busqueda = regexDeBusqueda(busquedaTexto);
  if (busqueda) condiciones.nombre = busqueda;

  const [organizaciones, total] = await Promise.all([
    Organizacion.find(condiciones).collation(ORDEN_ALFABETICO).sort({ nombre: 1 }).skip(salto).limit(limite),
    Organizacion.countDocuments(condiciones),
  ]);

  return { organizaciones, total, pagina, limite };
}

export async function obtener(id: string) {
  const organizacion = await Organizacion.findById(id);
  if (!organizacion) throw new ErrorHttp(404, "No existe la organización");
  return organizacion;
}

// el "as" es seguro: el schema valida cada campo al guardar
export async function crear(datos: DatosOrganizacion) {
  return Organizacion.create(datos as Partial<IOrganizacion>);
}

// PUT = reemplaza entera. set + save para q corran todas las validaciones del schema
export async function actualizar(id: string, datos: DatosOrganizacion) {
  const organizacion = await obtener(id);
  organizacion.set(datos);
  return organizacion.save();
}

export async function eliminar(id: string): Promise<void> {
  const organizacion = await obtener(id);
  // si tiene entregas no la dejo borrar: quedarian entregas apuntando a una organizacion q no existe
  if (await Entrega.exists({ organizacion: organizacion._id })) {
    throw new ErrorHttp(409, "No se puede borrar la organización porque tiene entregas registradas");
  }
  await organizacion.deleteOne();
}
