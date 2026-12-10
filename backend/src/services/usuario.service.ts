// busqueda de usuarios para el coordinador (ej elegir voluntarios para una campaña)
import { ROL, Usuario } from "../models/usuario.model.js";
import { regexDeBusqueda } from "../utils/busqueda.js";
import { ORDEN_ALFABETICO } from "../utils/orden.js";
import type { Paginacion } from "../utils/paginacion.js";

// solo voluntarios, buscando por nombre o por email. devuelve nombre y email, nada mas
export async function listarVoluntarios(busquedaTexto: unknown, { pagina, limite, salto }: Paginacion) {
  const busqueda = regexDeBusqueda(busquedaTexto);
  const condiciones = {
    rol: ROL.VOLUNTARIO,
    ...(busqueda && { $or: [{ nombre: busqueda }, { email: busqueda }] }),
  };

  const [voluntarios, total] = await Promise.all([
    Usuario.find(condiciones, { nombre: 1, email: 1 }).collation(ORDEN_ALFABETICO).sort({ nombre: 1 }).skip(salto).limit(limite),
    Usuario.countDocuments(condiciones),
  ]);
  return { voluntarios, total, pagina, limite };
}
