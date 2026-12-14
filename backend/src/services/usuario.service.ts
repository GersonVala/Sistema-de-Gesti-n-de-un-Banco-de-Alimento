// usuarios para el coordinador: el buscador de voluntarios (para las campañas) y la gestion de usuarios (alta, edicion, rol)
import { ROL, Usuario, type IUsuario, type Rol } from "../models/usuario.model.js";
import { aUsuarioPublico, exigirLetraYNumero, type DatosToken } from "./auth.service.js";
import { regexDeBusqueda } from "../utils/busqueda.js";
import { ErrorHttp } from "../utils/error-http.js";
import { filtroDeLista } from "../utils/filtros.js";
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

export interface FiltrosUsuarios {
  busqueda?: unknown;
  rol?: unknown;
}

// todos los usuarios (los dos roles), por nombre, filtrando por rol y buscando por nombre o email
// la contraseña no viaja nunca: en el schema tiene select: false
export async function listar(filtros: FiltrosUsuarios, { pagina, limite, salto }: Paginacion) {
  const rol = filtroDeLista(filtros.rol, Object.values(ROL), (v) => `El rol ${v} no existe`);
  const busqueda = regexDeBusqueda(filtros.busqueda);
  const condiciones = {
    ...(rol && { rol }),
    ...(busqueda && { $or: [{ nombre: busqueda }, { email: busqueda }] }),
  };

  const [usuarios, total] = await Promise.all([
    Usuario.find(condiciones, { nombre: 1, email: 1, rol: 1 }).collation(ORDEN_ALFABETICO).sort({ nombre: 1 }).skip(salto).limit(limite),
    Usuario.countDocuments(condiciones),
  ]);
  return { usuarios, total, pagina, limite };
}

// lo q el coordinador carga en el alta. aca el rol SI lo elige (en el registro publico no: siempre es voluntario)
export interface DatosUsuario {
  nombre?: unknown;
  email?: unknown;
  password?: unknown;
  rol?: unknown;
}

export async function crear(datos: DatosUsuario) {
  exigirLetraYNumero(datos.password);
  // el resto (obligatorios, formato de email, largo, rol valido) lo valida el schema. email repetido -> 409
  const usuario = await Usuario.create({ nombre: datos.nombre, email: datos.email, password: datos.password, rol: datos.rol } as Partial<IUsuario>);
  return aUsuarioPublico(usuario);
}

// editar nombre, email y rol. la contraseña NO se toca desde aca (se cambia con las solicitudes de restablecimiento)
export async function actualizar(id: string, datos: DatosUsuario, quienPide: DatosToken) {
  const usuario = await Usuario.findById(id);
  if (!usuario) throw new ErrorHttp(404, "No existe el usuario");

  const rolNuevo = datos.rol as Rol;
  if (rolNuevo !== usuario.rol) {
    // si te sacas el rol de coordinador perdes el acceso a esta misma pantalla
    if (usuario._id.toString() === quienPide.id) throw new ErrorHttp(409, "No podés cambiar tu propio rol");
    // sin ningun coordinador nadie puede administrar el sistema (solo se arreglaria tocando la base)
    if (usuario.rol === ROL.COORDINADOR && (await Usuario.countDocuments({ rol: ROL.COORDINADOR })) === 1) {
      throw new ErrorHttp(409, "Tiene que quedar al menos un coordinador");
    }
  }

  // set + save: corren las validaciones del schema (email, rol) y los setters (email en minuscula)
  usuario.set({ nombre: datos.nombre, email: datos.email, rol: datos.rol });
  await usuario.save();
  return aUsuarioPublico(usuario);
}
