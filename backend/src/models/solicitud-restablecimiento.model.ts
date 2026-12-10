import { Schema, model, type Types } from "mongoose";

// cuando alguien se olvida la contraseña no hay mail automatico: queda una solicitud
// y un coordinador la ve en su panel y le asigna una contraseña nueva (eso es la fase 6)

// los estados posibles de una solicitud (mismo patron q ROL en usuario.model.ts)
export const ESTADO_SOLICITUD = {
  PENDIENTE: "PENDIENTE",
  RESUELTA: "RESUELTA",
} as const;

export type EstadoSolicitud = (typeof ESTADO_SOLICITUD)[keyof typeof ESTADO_SOLICITUD];

export interface ISolicitudRestablecimiento {
  usuario: Types.ObjectId;
  estado: EstadoSolicitud;
}

const solicitudSchema = new Schema<ISolicitudRestablecimiento>(
  {
    // de quien es la solicitud. ref = relacion con Usuario (con populate traigo sus datos)
    usuario: { type: Schema.Types.ObjectId, ref: "Usuario", required: [true, "El usuario es obligatorio"] },
    // arranca PENDIENTE y pasa a RESUELTA cuando el coordinador asigna la contraseña nueva
    estado: {
      type: String,
      enum: { values: Object.values(ESTADO_SOLICITUD), message: "El estado {VALUE} no existe" },
      default: ESTADO_SOLICITUD.PENDIENTE,
    },
  },
  // createdAt = cuando la pidio (el coordinador las ve ordenadas por esto)
  { timestamps: true },
);

// el 3er parametro es el nombre de la coleccion: sin esto mongoose inventaria "solicitudrestablecimientos"
export const SolicitudRestablecimiento = model<ISolicitudRestablecimiento>(
  "SolicitudRestablecimiento",
  solicitudSchema,
  "solicitudes_restablecimiento",
);
