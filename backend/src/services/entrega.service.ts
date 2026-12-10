// la logica de entregas: armar una entrega para una organizacion sacando stock de los lotes
// el coordinador pide PRODUCTOS ("7 kg de arroz") y aca se eligen los lotes: primero el q vence antes (FEFO)
// el stock se descuenta al crearla (es una RESERVA): asi dos entregas pendientes no prometen el mismo arroz
import mongoose, { Types } from "mongoose";
import { Entrega, ESTADO_ENTREGA } from "../models/entrega.model.js";
import { Lote, type ILote } from "../models/lote.model.js";
import { Organizacion } from "../models/organizacion.model.js";
import { Producto, UNIDAD_MEDIDA, type IProducto } from "../models/producto.model.js";
import { ErrorHttp } from "../utils/error-http.js";
import { hoyEnArgentina } from "../utils/fechas.js";
import { formatearCantidad, redondear } from "../utils/unidades.js";
import { erroresDeValidacion } from "../utils/validacion.js";

export interface DatosItem {
  producto?: unknown;
  cantidad?: unknown;
}

export interface DatosEntrega {
  organizacion?: unknown;
  fecha?: unknown;
  items?: DatosItem[];
}

// un pedido ya validado: q producto y cuanto
interface Pedido {
  producto: mongoose.HydratedDocument<IProducto>;
  cantidad: number;
}

// valida cada producto pedido y junta los problemas con su numero ("Producto 3: ...")
async function validarItems(items: DatosItem[], problemas: string[]): Promise<Pedido[]> {
  const ids = items.map((i) => i?.producto).filter((id): id is string => typeof id === "string" && Types.ObjectId.isValid(id));
  // una sola consulta para todos los productos (y no una por item)
  const productos = new Map((await Producto.find({ _id: { $in: ids } })).map((p) => [p._id.toString(), p]));
  const pedidos: Pedido[] = [];
  const yaPedido = new Map<string, number>();

  items.forEach((item, i) => {
    const errores: string[] = [];
    const id = item?.producto;
    const cantidad = item?.cantidad;
    const producto = typeof id === "string" ? productos.get(id) : undefined;

    if (id === undefined || id === null || id === "") errores.push("Elegí el producto");
    else if (typeof id !== "string" || !Types.ObjectId.isValid(id)) errores.push('El valor de "producto" no es válido');
    else if (!producto) errores.push("No existe el producto elegido");

    if (cantidad === undefined || cantidad === null) errores.push("La cantidad es obligatoria");
    else if (typeof cantidad !== "number" || !(cantidad > 0)) errores.push("La cantidad tiene que ser mayor a 0");
    else if (producto?.unidadMedida === UNIDAD_MEDIDA.UNIDAD && !Number.isInteger(cantidad)) {
      errores.push(`${producto.nombre} se cuenta por unidades, la cantidad tiene que ser un número entero`);
    }

    // el mismo producto dos veces: q lo sume la persona, no adivino q quiso decir
    if (producto && yaPedido.has(producto.id)) {
      errores.push(`${producto.nombre} ya está en el producto ${yaPedido.get(producto.id)! + 1}`);
    } else if (producto) {
      yaPedido.set(producto.id, i);
    }

    if (errores.length) problemas.push(...errores.map((e) => `Producto ${i + 1}: ${e}`));
    else pedidos.push({ producto: producto!, cantidad: cantidad as number });
  });

  return pedidos;
}

export async function crear(datos: DatosEntrega) {
  if (!Array.isArray(datos.items) || datos.items.length === 0) {
    throw new ErrorHttp(400, "La entrega tiene que tener al menos un producto");
  }

  // 1) validar todo junto (sin tocar el stock)
  const entrega = new Entrega({ organizacion: datos.organizacion, fecha: datos.fecha, estado: ESTADO_ENTREGA.PENDIENTE });
  const problemas = await erroresDeValidacion(entrega, ["organizacion", "fecha"]);
  if (!problemas.length && !(await Organizacion.exists({ _id: entrega.organizacion }))) {
    problemas.push("No existe la organización elegida");
  }
  if (entrega.fecha && entrega.fecha < hoyEnArgentina()) problemas.push("La fecha de entrega no puede ser anterior a hoy");
  const pedidos = await validarItems(datos.items, problemas);
  if (problemas.length) throw new ErrorHttp(400, "Los datos enviados no son válidos", problemas);

  // 2) elegir los lotes y descontar, todo en una transaccion: si algo falla no queda nada descontado
  await mongoose.connection.transaction(async (session) => {
    // los lotes q sirven para cada producto: con algo disponible y q el dia de la entrega no esten vencidos
    // ordenados por vencimiento: el q vence antes sale primero (FEFO)
    // OJO: de a una consulta (for, no Promise.all): una transaccion no admite consultas en paralelo
    // en la misma sesion (mongo responde "Only servers in a sharded cluster can start a new transaction...")
    const lotesPorPedido: mongoose.HydratedDocument<ILote>[][] = [];
    for (const pedido of pedidos) {
      lotesPorPedido.push(
        await Lote.find({ producto: pedido.producto._id, cantidadDisponible: { $gt: 0 }, fechaVencimiento: { $gte: entrega.fecha } })
          .sort({ fechaVencimiento: 1, _id: 1 })
          .session(session),
      );
    }

    // primero me fijo si alcanza TODO, y digo todo lo q falta de una vez
    const faltantes = pedidos.flatMap((pedido, i) => {
      const hay = redondear(lotesPorPedido[i]!.reduce((suma, lote) => suma + lote.cantidadDisponible, 0));
      const { nombre, unidadMedida } = pedido.producto;
      return hay < pedido.cantidad
        ? [`${nombre}: hay ${formatearCantidad(hay, unidadMedida)} disponibles y se pidieron ${formatearCantidad(pedido.cantidad, unidadMedida)}`]
        : [];
    });
    if (faltantes.length) throw new ErrorHttp(409, "No alcanza el stock para armar la entrega", faltantes);

    const items: { lote: Types.ObjectId; cantidad: number }[] = [];
    for (const [i, pedido] of pedidos.entries()) {
      let resta = pedido.cantidad;
      for (const lote of lotesPorPedido[i]!) {
        if (resta <= 0) break;
        const tomar = redondear(Math.min(resta, lote.cantidadDisponible));
        // si otra entrega toca este lote al mismo tiempo, mongo lo detecta (conflicto de escritura) y mongoose
        // REINTENTA toda la transaccion leyendo el stock nuevo: nunca se descuenta dos veces lo mismo
        await Lote.updateOne({ _id: lote._id }, { $inc: { cantidadDisponible: -tomar } }, { session });
        items.push({ lote: lote._id, cantidad: tomar });
        resta = redondear(resta - tomar);
      }
    }

    entrega.items = items;
    await entrega.save({ session });
  });

  return obtener(entrega._id.toString());
}

// la entrega con su organizacion y, por cada item, el lote (con su producto) del q salio
export async function obtener(id: string) {
  const entrega = await Entrega.findById(id)
    .populate("organizacion")
    .populate({ path: "items.lote", populate: { path: "producto" } });
  if (!entrega) throw new ErrorHttp(404, "No existe la entrega");
  return entrega;
}
