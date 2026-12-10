// la logica de donaciones: una donacion (quien y cuando) + sus lotes (q producto, cuanto y cuando vence)
// se registran juntos en una TRANSACCION: o se guarda todo, o no se guarda nada
import mongoose, { Types } from "mongoose";
import { Donacion } from "../models/donacion.model.js";
import { Donante } from "../models/donante.model.js";
import { Lote } from "../models/lote.model.js";
import { Producto, UNIDAD_MEDIDA } from "../models/producto.model.js";
import { ErrorHttp } from "../utils/error-http.js";
import { mensajesDeValidacion } from "../utils/validacion.js";

export interface DatosLote {
  producto?: unknown;
  cantidad?: unknown;
  fechaVencimiento?: unknown;
}

export interface DatosDonacion {
  donante?: unknown;
  fechaIngreso?: unknown;
  lotes?: DatosLote[];
}

// los errores de validacion de un documento, o [] si esta todo bien
// validate(campos) valida solo esos campos: asi no repito el mismo error en cantidad y cantidadDisponible
async function erroresDe(documento: mongoose.Document, campos?: string[]): Promise<string[]> {
  try {
    await documento.validate(campos);
    return [];
  } catch (error) {
    if (error instanceof mongoose.Error.ValidationError) return mensajesDeValidacion(error);
    throw error;
  }
}

export async function crear(datos: DatosDonacion) {
  if (!Array.isArray(datos.lotes) || datos.lotes.length === 0) {
    throw new ErrorHttp(400, "La donación tiene que tener al menos un lote");
  }

  // armo los documentos SIN guardarlos: primero junto todos los problemas, despues guardo
  // asi la persona ve de una vez todo lo q tiene q corregir (y no un error por vez)
  const donacion = new Donacion({ donante: datos.donante, fechaIngreso: datos.fechaIngreso });
  const problemas = await erroresDe(donacion);
  if (donacion.donante && !problemas.length && !(await Donante.exists({ _id: donacion.donante }))) {
    problemas.push("No existe el donante elegido");
  }

  const lotes = datos.lotes.map(
    (lote) =>
      new Lote({
        donacion: donacion._id,
        producto: lote?.producto,
        cantidad: lote?.cantidad,
        // lo disponible arranca igual a lo donado: no lo elige el cliente
        cantidadDisponible: lote?.cantidad,
        fechaVencimiento: lote?.fechaVencimiento,
      }),
  );

  // traigo de una sola consulta todos los productos q se nombran (y no uno por lote)
  const ids = lotes.map((lote) => lote.producto).filter((id): id is Types.ObjectId => id instanceof Types.ObjectId);
  const productos = new Map((await Producto.find({ _id: { $in: ids } })).map((p) => [p._id.toString(), p]));

  // for con indice (y no forEach) xq adentro hay await
  for (const [i, lote] of lotes.entries()) {
    const errores = await erroresDe(lote, ["producto", "cantidad", "fechaVencimiento"]);
    const producto = lote.producto ? productos.get(lote.producto.toString()) : undefined;

    if (lote.producto && !producto) errores.push("No existe el producto elegido");
    // 2,5 jabones no tiene sentido: si se cuenta por unidades, la cantidad va entera
    if (producto?.unidadMedida === UNIDAD_MEDIDA.UNIDAD && !Number.isInteger(lote.cantidad) && lote.cantidad > 0) {
      errores.push(`${producto.nombre} se cuenta por unidades, la cantidad tiene que ser un número entero`);
    }
    // puede vencer el mismo dia q entro, pero no antes (seria aceptar algo ya vencido)
    if (lote.fechaVencimiento && donacion.fechaIngreso && lote.fechaVencimiento < donacion.fechaIngreso) {
      errores.push("La fecha de vencimiento no puede ser anterior a la fecha de ingreso");
    }

    // "Lote 3: ..." para q se sepa cual de todos hay q corregir (contando desde 1, como lo ve la persona)
    problemas.push(...errores.map((error) => `Lote ${i + 1}: ${error}`));
  }

  if (problemas.length) throw new ErrorHttp(400, "Los datos enviados no son válidos", problemas);

  // la transaccion: si falla guardar los lotes, mongo deshace tambien la donacion
  // (sin esto quedaria una donacion "fantasma", sin ningun producto)
  await mongoose.connection.transaction(async (session) => {
    await donacion.save({ session });
    await Lote.insertMany(lotes, { session });
  });

  return obtener(donacion._id.toString());
}

// la donacion con su donante y sus lotes (cada uno con su producto), los q vencen antes primero
export async function obtener(id: string) {
  const donacion = await Donacion.findById(id).populate("donante");
  if (!donacion) throw new ErrorHttp(404, "No existe la donación");
  const lotes = await Lote.find({ donacion: donacion._id }).populate("producto").sort({ fechaVencimiento: 1 });
  return { ...donacion.toObject(), lotes };
}
