// migracion con donaciones de ejemplo (semilla), sobre los donantes y productos de datos-ejemplo-catalogos
// las fechas son RELATIVAS al dia en q se corre: asi la demo siempre muestra lotes q vencen hoy, en unos dias,
// en meses y algunos ya vencidos (con fechas fijas, en dos meses estaria todo vencido)
//
// OJO: migrate-mongo usa el driver de mongo directo, NO pasa por mongoose ni por el service:
// las reglas (vencimiento >= ingreso, enteros si es por unidad) se respetan a mano y el test las controla
//
// no hay lotes "entregados en parte": no habria ninguna entrega q lo explique. eso llega con las entregas (fase 4)

// todo lo q carga esta migracion lleva esta fecha de creacion: asi se sabe q ya corrio y el down sabe q es suyo
const FECHA_CARGA = new Date("2026-12-10T05:00:00.000Z");
const UN_DIA = 24 * 60 * 60 * 1000;

// diasAtras = hace cuantos dias ingreso. venceEn = en cuantos dias vence cada lote, contando desde HOY
// (negativo = ya vencio)
export const DONACIONES = [
  {
    donante: "Supermercado Barrio Norte",
    diasAtras: 2,
    lotes: [
      { producto: "Leche larga vida", cantidad: 24, venceEn: 0 },
      { producto: "Arroz", cantidad: 30, venceEn: 180 },
      { producto: "Fideos secos", cantidad: 20, venceEn: 240 },
    ],
  },
  {
    donante: "Panadería La Espiga",
    diasAtras: 3,
    lotes: [
      { producto: "Harina de trigo", cantidad: 25, venceEn: 3 },
      { producto: "Azúcar", cantidad: 10, venceEn: 200 },
    ],
  },
  {
    donante: "María Fernández",
    diasAtras: 5,
    lotes: [
      { producto: "Puré de tomate", cantidad: 12, venceEn: 5 },
      { producto: "Aceite de girasol", cantidad: 6, venceEn: 300 },
    ],
  },
  {
    donante: "Distribuidora El Sol",
    diasAtras: 10,
    lotes: [
      { producto: "Agua mineral", cantidad: 48, venceEn: 120 },
      { producto: "Lavandina", cantidad: 12, venceEn: 365 },
    ],
  },
  {
    donante: "Frigorífico San Jorge",
    diasAtras: 12,
    lotes: [{ producto: "Carne picada", cantidad: 15.5, venceEn: 6 }],
  },
  {
    donante: "Verdulería Los Hermanos",
    diasAtras: 15,
    lotes: [
      { producto: "Manzanas", cantidad: 20, venceEn: -2 },
      { producto: "Papas", cantidad: 40, venceEn: 1 },
    ],
  },
  {
    donante: "Lácteos del Valle",
    diasAtras: 20,
    lotes: [
      { producto: "Leche en polvo", cantidad: 8, venceEn: 90 },
      { producto: "Leche larga vida", cantidad: 30, venceEn: -1 },
    ],
  },
  {
    donante: "Familia Domínguez",
    diasAtras: 30,
    lotes: [
      { producto: "Jabón en pan", cantidad: 20, venceEn: 400 },
      { producto: "Pañales", cantidad: 50, venceEn: 500 },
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

// los documentos de una coleccion por nombre normalizado. si falta alguno, corta
async function buscarPorNombre(coleccion, nombres) {
  const documentos = await coleccion.find({}, { projection: { nombre: 1 } }).toArray();
  const porNombre = new Map(documentos.map((doc) => [normalizar(doc.nombre), doc._id]));
  if (nombres.some((nombre) => !porNombre.has(normalizar(nombre)))) {
    throw new Error("Faltan los datos de ejemplo de los catálogos: corré primero la migración datos-ejemplo-catalogos");
  }
  return (nombre) => porNombre.get(normalizar(nombre));
}

export async function up(db, client) {
  const donaciones = db.collection("donaciones");
  const lotes = db.collection("lotes");
  // si ya corrio no hago nada: se puede correr dos veces sin duplicar
  if (await donaciones.findOne({ createdAt: FECHA_CARGA })) return;

  const idDonante = await buscarPorNombre(db.collection("donantes"), DONACIONES.map((d) => d.donante));
  const idProducto = await buscarPorNombre(
    db.collection("productos"),
    DONACIONES.flatMap((d) => d.lotes.map((l) => l.producto)),
  );

  const hoy = hoyEnArgentina().getTime();
  const fecha = (dias) => new Date(hoy + dias * UN_DIA);
  const marcas = { createdAt: FECHA_CARGA, updatedAt: FECHA_CARGA };

  // igual q la api: las donaciones y sus lotes en una transaccion (o todo o nada)
  const session = client.startSession();
  try {
    await session.withTransaction(async () => {
      const { insertedIds } = await donaciones.insertMany(
        DONACIONES.map((d) => ({ donante: idDonante(d.donante), fechaIngreso: fecha(-d.diasAtras), ...marcas })),
        { session },
      );
      await lotes.insertMany(
        DONACIONES.flatMap((d, i) =>
          d.lotes.map((l) => ({
            donacion: insertedIds[i],
            producto: idProducto(l.producto),
            cantidad: l.cantidad,
            cantidadDisponible: l.cantidad,
            fechaVencimiento: fecha(l.venceEn),
            ...marcas,
          })),
        ),
        { session },
      );
    });
  } finally {
    await session.endSession();
  }
}

// borra solo lo q cargo esta migracion (las donaciones con su fecha de carga, y los lotes de esas donaciones)
export async function down(db, client) {
  const donaciones = await db.collection("donaciones").find({ createdAt: FECHA_CARGA }, { projection: { _id: 1 } }).toArray();
  const ids = donaciones.map((d) => d._id);
  const session = client.startSession();
  try {
    await session.withTransaction(async () => {
      await db.collection("lotes").deleteMany({ donacion: { $in: ids } }, { session });
      await db.collection("donaciones").deleteMany({ _id: { $in: ids } }, { session });
    });
  } finally {
    await session.endSession();
  }
}
