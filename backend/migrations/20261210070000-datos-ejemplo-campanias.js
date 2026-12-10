// migracion con campañas de ejemplo (semilla). las fechas son RELATIVAS al dia en q se corre:
// asi la demo siempre tiene campañas finalizadas, en curso y proximas
//
// NO crea usuarios: para eso habria q poner contraseñas en el repo (aunque sean de prueba, quedan expuestas)
// reparte los voluntarios q YA existen (los q se registraron desde la app). si no hay, quedan sin voluntarios
//
// OJO: migrate-mongo usa el driver de mongo directo, NO pasa por mongoose: la regla "fin >= inicio"
// se respeta a mano y el test la controla

// todo lo q carga esta migracion lleva esta fecha de creacion: asi se sabe q ya corrio y el down sabe q es suyo
const FECHA_CARGA = new Date("2026-12-10T07:00:00.000Z");
const UN_DIA = 24 * 60 * 60 * 1000;
// cuantos voluntarios van a cada campaña (como mucho)
const POR_CAMPANIA = 2;

// empieza y termina = en cuantos dias, contando desde HOY (negativo = ya paso)
export const CAMPANIAS = [
  {
    nombre: "Colecta de invierno",
    descripcion: "Alimentos no perecederos y leche para los comedores",
    lugar: "Club Atlético Villa Sur",
    empieza: -40,
    termina: -38,
  },
  {
    nombre: "Recolección en la feria",
    descripcion: "Frutas y verduras que los puesteros no venden",
    lugar: "Feria de la Plaza Flores",
    empieza: -10,
    termina: -10,
  },
  {
    nombre: "Colecta en supermercados",
    descripcion: "Mesa en la entrada de los supermercados adheridos",
    lugar: "Supermercado Barrio Norte",
    empieza: -1,
    termina: 2,
  },
  {
    nombre: "Juntada de útiles de higiene",
    lugar: "Parroquia San Cayetano",
    empieza: 0,
    termina: 0,
  },
  {
    nombre: "Colecta de fin de año",
    descripcion: "Pan dulce, sidra y alimentos para las fiestas",
    lugar: "Plaza de Liniers",
    empieza: 5,
    termina: 7,
  },
  {
    nombre: "Recolección escolar",
    descripcion: "Cada curso junta alimentos durante una semana",
    lugar: "Escuela N° 12 D.E. 20",
    empieza: 20,
    termina: 26,
  },
];

// el dia de hoy en Argentina a las 00:00 UTC (igual q la app: asi se guardan las fechas de calendario)
function hoyEnArgentina() {
  const dia = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Argentina/Buenos_Aires" }).format(new Date());
  return new Date(`${dia}T00:00:00.000Z`);
}

export async function up(db) {
  const campanias = db.collection("campanias");
  // si ya corrio no hago nada: se puede correr dos veces sin duplicar
  if (await campanias.findOne({ createdAt: FECHA_CARGA })) return;

  // los voluntarios q ya existen, siempre en el mismo orden (el primero q se registro primero)
  const voluntarios = await db
    .collection("usuarios")
    .find({ rol: "VOLUNTARIO" }, { projection: { _id: 1 } })
    .sort({ createdAt: 1, _id: 1 })
    .toArray();
  // se reparten en ronda: la campaña 1 se lleva los primeros, la 2 los siguientes, y asi
  // a cada campaña va como mucho la MITAD de los voluntarios: asi nadie queda en todas
  // y "Mis campañas" muestra de verdad solo las de cada uno (con uno solo, no queda otra q ponerlo en todas)
  const cuantos = Math.min(POR_CAMPANIA, Math.ceil(voluntarios.length / 2));
  const voluntariosDe = (i) =>
    Array.from({ length: cuantos }, (_, j) => voluntarios[(i * cuantos + j) % voluntarios.length]._id);

  const hoy = hoyEnArgentina().getTime();
  const fecha = (dias) => new Date(hoy + dias * UN_DIA);

  await campanias.insertMany(
    CAMPANIAS.map((c, i) => ({
      nombre: c.nombre,
      ...(c.descripcion ? { descripcion: c.descripcion } : {}),
      lugar: c.lugar,
      fechaInicio: fecha(c.empieza),
      fechaFin: fecha(c.termina),
      // sin repetidos (con un solo voluntario, la ronda lo pondria dos veces)
      voluntarios: [...new Map(voluntariosDe(i).map((id) => [String(id), id])).values()],
      createdAt: FECHA_CARGA,
      updatedAt: FECHA_CARGA,
    })),
  );
}

// borra solo lo q cargo esta migracion (por la fecha de carga)
export async function down(db) {
  await db.collection("campanias").deleteMany({ createdAt: FECHA_CARGA });
}
