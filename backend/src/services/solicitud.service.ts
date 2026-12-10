// las solicitudes de "olvide mi contraseña": el coordinador las ve y le asigna una contraseña nueva al usuario
// (no hay mails en este sistema: el coordinador le pasa la contraseña nueva a la persona en mano)
import mongoose from "mongoose";
import { Usuario } from "../models/usuario.model.js";
import { ESTADO_SOLICITUD, SolicitudRestablecimiento } from "../models/solicitud-restablecimiento.model.js";
import { ErrorHttp } from "../utils/error-http.js";
import { filtroDeLista } from "../utils/filtros.js";
import type { Paginacion } from "../utils/paginacion.js";

// del usuario solo se muestra nombre y email (la contraseña ya viene excluida por el schema)
const USUARIO = { path: "usuario", select: "nombre email" };

export async function listar(estadoTexto: unknown, { pagina, limite, salto }: Paginacion) {
  const estado = filtroDeLista(estadoTexto, Object.values(ESTADO_SOLICITUD), (v) => `El estado ${v} no existe`);
  const condiciones = estado ? { estado } : {};

  const [solicitudes, total] = await Promise.all([
    SolicitudRestablecimiento.find(condiciones).sort({ createdAt: -1, _id: -1 }).skip(salto).limit(limite).populate(USUARIO),
    SolicitudRestablecimiento.countDocuments(condiciones),
  ]);
  return { solicitudes, total, pagina, limite };
}

// cambia la contraseña Y marca la solicitud como resuelta en una transaccion:
// si una de las dos falla, no queda una contraseña cambiada con la solicitud pendiente (ni al reves)
export async function resolver(id: string, password: unknown) {
  await mongoose.connection.transaction(async (session) => {
    const solicitud = await SolicitudRestablecimiento.findById(id).session(session);
    if (!solicitud) throw new ErrorHttp(404, "No existe la solicitud");
    // se lee adentro de la transaccion: si dos coordinadores la resuelven a la vez, el segundo ve RESUELTA
    if (solicitud.estado !== ESTADO_SOLICITUD.PENDIENTE) throw new ErrorHttp(409, "La solicitud ya fue resuelta");

    const usuario = await Usuario.findById(solicitud.usuario).session(session);
    if (!usuario) throw new ErrorHttp(404, "El usuario de la solicitud ya no existe");

    // el schema valida el largo y el pre("save") la hashea: la misma regla q en el registro
    usuario.password = password as string;
    await usuario.save({ session });

    solicitud.estado = ESTADO_SOLICITUD.RESUELTA;
    await solicitud.save({ session });
  });

  return SolicitudRestablecimiento.findById(id).populate(USUARIO);
}
