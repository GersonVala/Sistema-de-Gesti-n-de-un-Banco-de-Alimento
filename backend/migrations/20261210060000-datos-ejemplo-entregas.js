// migracion con entregas de ejemplo (semilla), sobre las organizaciones de datos-ejemplo-catalogos
// y el stock de datos-ejemplo-donaciones. las fechas son RELATIVAS al dia en q se corre, igual q las donaciones
//
// los lotes se eligen como la app: primero el q vence antes (FEFO), nunca uno vencido para el dia de la entrega
// y nunca uno q todavia no habia ingresado. las entregadas y pendientes descuentan stock, las canceladas no
//
// OJO: migrate-mongo usa el driver de mongo directo, NO pasa por mongoose ni por el service:
// las reglas se respetan a mano y el test las controla

// todo lo q carga esta migracion lleva esta fecha de creacion: asi se sabe q ya corrio y el down sabe q es suyo
const FECHA_CARGA = new Date("2026-12-10T06:00:00.000Z");
// la fecha de carga de datos-ejemplo-donaciones: el stock q se usa es SOLO el de esas donaciones
const FECHA_CARGA_DONACIONES = new Date("2026-12-10T05:00:00.000Z");
const UN_DIA = 24 * 60 * 60 * 1000;

// dia = en cuantos dias es la entrega contando desde HOY (negativo = ya paso)
// van en orden de fecha: el stock se va descontando en el mismo orden en q habria pasado
export const ENTREGAS = [
  {
    organizacion: "Hogar Santa Ana",
    dia: -6,
    estado: "ENTREGADA",
    items: [
      { producto: "Pañales", cantidad: 15 },
      { producto: "Jabón en pan", cantidad: 6 },
      // sale del lote q hoy figura vencido: ese dia todavia estaba bien
      { producto: "Leche larga vida", cantidad: 8 },
    ],
  },
  {
    organizacion: "Comedor Los Pibes",
    dia: -4,
    estado: "ENTREGADA",
    items: [
      { producto: "Agua mineral", cantidad: 12 },
      { producto: "Manzanas", cantidad: 8 },
      { producto: "Papas", cantidad: 10 },
    ],
  },
  {
    organizacion: "Merendero Rayito de Sol",
    dia: -3,
    estado: "CANCELADA",
    items: [{ producto: "Leche en polvo", cantidad: 2 }],
  },
  {
    organizacion: "Comedor Comunitario San Cayetano",
    dia: -1,
    estado: "ENTREGADA",
    items: [
      { producto: "Harina de trigo", cantidad: 10 },
      { producto: "Puré de tomate", cantidad: 4 },
      { producto: "Carne picada", cantidad: 5.5 },
      // ayer servian los dos lotes de leche: sale del q vencia ayer mismo (FEFO), no del q vence hoy
      { producto: "Leche larga vida", cantidad: 6 },
    ],
  },
  {
    organizacion: "Merendero Manitos Unidas",
    dia: 0,
    estado: "PENDIENTE",
    items: [
      { producto: "Leche larga vida", cantidad: 10 },
      { producto: "Papas", cantidad: 6 },
    ],
  },
  {
    organizacion: "Comedor La Olla Popular",
    dia: 2,
    estado: "PENDIENTE",
    items: [
      { producto: "Arroz", cantidad: 12 },
      { producto: "Fideos secos", cantidad: 8 },
      { producto: "Aceite de girasol", cantidad: 2 },
    ],
  },
];

// el dia de hoy en Argentina a las 00:00 UTC (igual q la app: asi se guardan las fechas de calendario)
function hoyEnArgentina() {
  const dia = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Argentina/Buenos_Aires" }).format(new Date());
  return new Date(`${dia}T00:00:00.000Z`);
}

// "Azúcar" = "azucar": compara sin mayusculas ni tildes (igual q el indice unico de productos)
function normalizar(texto) {
  return texto.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();
}

// sin errores de coma flotante: 15.5 - 5.5 tiene q dar 10, no 9.999999
const redondear = (n) => Math.round(n * 1000) / 1000;

// arma las entregas eligiendo los lotes (FEFO) sobre el stock q hay AHORA. no escribe nada
// si a algun producto no le alcanza (ej alguien ya lo uso desde la app), corta con el detalle
async function armarEntregas(db, session, hoy) {
  const donaciones = await db
    .collection("donaciones")
    .find({ createdAt: FECHA_CARGA_DONACIONES }, { projection: { fechaIngreso: 1 }, session })
    .toArray();
  if (donaciones.length === 0) {
    throw new Error("Faltan las donaciones de ejemplo: corré primero la migración datos-ejemplo-donaciones");
  }
  const ingreso = new Map(donaciones.map((d) => [String(d._id), d.fechaIngreso.getTime()]));
  const lotes = await db
    .collection("lotes")
    .find({ donacion: { $in: donaciones.map((d) => d._id) } }, { session })
    .sort({ fechaVencimiento: 1, _id: 1 })
    .toArray();
  // el stock q queda de cada lote, mientras se van armando las entregas en orden
  const queda = new Map(lotes.map((l) => [String(l._id), l.cantidadDisponible]));

  const organizaciones = await db.collection("organizaciones").find({}, { projection: { nombre: 1 }, session }).toArray();
  const productos = await db.collection("productos").find({}, { projection: { nombre: 1 }, session }).toArray();
  const idOrganizacion = new Map(organizaciones.map((o) => [normalizar(o.nombre), o._id]));
  const idProducto = new Map(productos.map((p) => [normalizar(p.nombre), String(p._id)]));

  const faltantes = [];
  const entregas = ENTREGAS.map((entrega) => {
    const fecha = hoy + entrega.dia * UN_DIA;
    const items = [];
    for (const { producto, cantidad } of entrega.items) {
      // los lotes de ese producto q ya habian ingresado y no estaban vencidos ese dia, el q vence antes primero
      const posibles = lotes.filter(
        (l) =>
          String(l.producto) === idProducto.get(normalizar(producto)) &&
          ingreso.get(String(l.donacion)) <= fecha &&
          l.fechaVencimiento.getTime() >= fecha &&
          queda.get(String(l._id)) > 0,
      );
      let falta = cantidad;
      for (const lote of posibles) {
        if (falta <= 0) break;
        const tomar = redondear(Math.min(falta, queda.get(String(lote._id))));
        items.push({ lote: lote._id, cantidad: tomar });
        falta = redondear(falta - tomar);
        // una cancelada no se llevo nada: el lote queda igual para las q siguen
        if (entrega.estado !== "CANCELADA") queda.set(String(lote._id), redondear(queda.get(String(lote._id)) - tomar));
      }
      if (falta > 0) faltantes.push(producto);
    }
    return { organizacion: idOrganizacion.get(normalizar(entrega.organizacion)), fecha: new Date(fecha), estado: entrega.estado, items };
  });

  if (faltantes.length > 0) {
    throw new Error(
      `No alcanza el stock de ejemplo para las entregas: ${[...new Set(faltantes)].join(", ")}. ` +
        "Seguramente ya se usó desde la app: corré esta migración sobre una base recién cargada",
    );
  }
  return entregas;
}

export async function up(db, client) {
  const entregas = db.collection("entregas");
  // si ya corrio no hago nada: se puede correr dos veces sin duplicar ni descontar dos veces
  if (await entregas.findOne({ createdAt: FECHA_CARGA })) return;

  const hoy = hoyEnArgentina().getTime();
  const marcas = { createdAt: FECHA_CARGA, updatedAt: FECHA_CARGA };

  // igual q la api: las entregas y el descuento de los lotes en una transaccion (o todo o nada)
  // la lectura del stock tambien va adentro: si otro lo cambia en el medio, mongo reintenta con el stock nuevo
  const session = client.startSession();
  try {
    await session.withTransaction(async () => {
      const armadas = await armarEntregas(db, session, hoy);
      await entregas.insertMany(armadas.map((e) => ({ ...e, ...marcas })), { session });
      // de a uno: la transaccion no admite operaciones en paralelo
      for (const entrega of armadas) {
        if (entrega.estado === "CANCELADA") continue;
        for (const item of entrega.items) {
          await db.collection("lotes").updateOne({ _id: item.lote }, { $inc: { cantidadDisponible: -item.cantidad } }, { session });
        }
      }
    });
  } finally {
    await session.endSession();
  }
}

// devuelve el stock q se llevaron sus entregas y borra SOLO esas entregas
// (si borrara sin devolver, el stock quedaria descontado sin ninguna entrega q lo explique)
export async function down(db, client) {
  const session = client.startSession();
  try {
    await session.withTransaction(async () => {
      const entregas = await db.collection("entregas").find({ createdAt: FECHA_CARGA }, { session }).toArray();
      for (const entrega of entregas) {
        if (entrega.estado === "CANCELADA") continue;
        for (const item of entrega.items) {
          await db.collection("lotes").updateOne({ _id: item.lote }, { $inc: { cantidadDisponible: item.cantidad } }, { session });
        }
      }
      await db.collection("entregas").deleteMany({ _id: { $in: entregas.map((e) => e._id) } }, { session });
    });
  } finally {
    await session.endSession();
  }
}
