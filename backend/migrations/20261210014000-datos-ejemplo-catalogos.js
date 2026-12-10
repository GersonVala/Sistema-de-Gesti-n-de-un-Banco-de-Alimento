// migracion con datos de ejemplo ("semilla" o seed) de los catalogos: donantes, organizaciones y productos
// sirve para q al levantar el sistema con la base vacia las pantallas tengan algo q mostrar
// (paginacion, filtros, busqueda). los nombres son inventados
//
// OJO: migrate-mongo usa el driver de mongo directo, NO pasa por mongoose: no hay validaciones del schema.
// por eso los datos tienen q respetar las listas a mano (el test los valida contra los modelos)

// todo lo q carga esta migracion lleva esta fecha de creacion: asi el down sabe cuales son suyos
// (si alguien cargo a mano un registro con el mismo nombre, tiene otra fecha y no se borra)
const FECHA_CARGA = new Date("2026-12-10T00:00:00.000Z");

// mas de 10 donantes a proposito: asi se ve la pagina 2 del listado
export const DONANTES = [
  { nombre: "Almacén Don Pedro", tipo: "EMPRESA", email: "contacto@almacendonpedro.com.ar", telefono: "11 4523-1180" },
  { nombre: "Panadería La Espiga", tipo: "EMPRESA", email: "laespiga.panaderia@gmail.com", telefono: "11 4781-3302" },
  { nombre: "Distribuidora El Sol", tipo: "EMPRESA", email: "ventas@distribuidoraelsol.com.ar", telefono: "11 4302-7745" },
  { nombre: "Frigorífico San Jorge", tipo: "EMPRESA", telefono: "11 4209-5561" },
  { nombre: "Verdulería Los Hermanos", tipo: "EMPRESA", telefono: "11 15 6234-8890" },
  { nombre: "Lácteos del Valle", tipo: "EMPRESA", email: "rrhh@lacteosdelvalle.com.ar" },
  { nombre: "Supermercado Barrio Norte", tipo: "EMPRESA", email: "donaciones@superbarrionorte.com.ar", telefono: "11 4821-0099" },
  { nombre: "Club Atlético Villa Sur", tipo: "EMPRESA", email: "secretaria@cavillasur.org.ar" },
  { nombre: "María Fernández", tipo: "PARTICULAR", email: "mariafernandez82@gmail.com", telefono: "11 15 4412-7788" },
  { nombre: "Jorge Gutiérrez", tipo: "PARTICULAR", telefono: "11 15 3398-2210" },
  { nombre: "Lucía Benítez", tipo: "PARTICULAR", email: "lucia.benitez@hotmail.com" },
  { nombre: "Carlos Romero", tipo: "PARTICULAR" },
  { nombre: "Ana Sosa", tipo: "PARTICULAR", email: "anasosa.ok@gmail.com", telefono: "11 15 5021-6634" },
  { nombre: "Familia Domínguez", tipo: "PARTICULAR", telefono: "11 4655-2047" },
];

export const ORGANIZACIONES = [
  { nombre: "Comedor Los Pibes", direccion: "Av. Rivadavia 8450, Floresta", telefono: "11 4671-2233", personasAsistidas: 120 },
  { nombre: "Merendero Rayito de Sol", direccion: "Pasaje Ñandú 1320, Villa Lugano", personasAsistidas: 65 },
  { nombre: "Comedor Comunitario San Cayetano", direccion: "Cuzco 455, Liniers", telefono: "11 4643-9010", personasAsistidas: 200 },
  { nombre: "Hogar Santa Ana", direccion: "Bogotá 3120, Flores", telefono: "11 4612-5578", personasAsistidas: 35 },
  { nombre: "Merendero Manitos Unidas", direccion: "Larrazábal 2890, Mataderos", personasAsistidas: 80 },
  { nombre: "Comedor La Olla Popular", direccion: "Av. Eva Perón 6100, Parque Avellaneda", telefono: "11 4635-7781", personasAsistidas: 150 },
];

// cubre todas las categorias y las 3 unidades (asi los filtros tienen algo q mostrar)
export const PRODUCTOS = [
  { nombre: "Arroz", categoria: "ALMACEN", unidadMedida: "KG" },
  { nombre: "Fideos secos", categoria: "ALMACEN", unidadMedida: "KG" },
  { nombre: "Harina de trigo", categoria: "ALMACEN", unidadMedida: "KG" },
  { nombre: "Azúcar", categoria: "ALMACEN", unidadMedida: "KG" },
  { nombre: "Aceite de girasol", categoria: "ALMACEN", unidadMedida: "LITRO" },
  { nombre: "Puré de tomate", categoria: "ALMACEN", unidadMedida: "UNIDAD" },
  { nombre: "Leche larga vida", categoria: "LACTEOS", unidadMedida: "LITRO" },
  { nombre: "Leche en polvo", categoria: "LACTEOS", unidadMedida: "KG" },
  { nombre: "Manzanas", categoria: "FRUTAS_Y_VERDURAS", unidadMedida: "KG" },
  { nombre: "Papas", categoria: "FRUTAS_Y_VERDURAS", unidadMedida: "KG" },
  { nombre: "Carne picada", categoria: "CARNES", unidadMedida: "KG" },
  { nombre: "Agua mineral", categoria: "BEBIDAS", unidadMedida: "LITRO" },
  { nombre: "Jabón en pan", categoria: "HIGIENE_Y_LIMPIEZA", unidadMedida: "UNIDAD" },
  { nombre: "Lavandina", categoria: "HIGIENE_Y_LIMPIEZA", unidadMedida: "LITRO" },
  { nombre: "Pañales", categoria: "OTROS", unidadMedida: "UNIDAD" },
];

// para comparar nombres sin importar mayusculas ni tildes ("Azúcar" = "azucar"), igual q el indice de productos
// normalize("NFD") separa la letra de su tilde ("ú" -> "u" + "´") y el replace borra las tildes sueltas
function normalizar(texto) {
  return texto.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();
}

// inserta en la coleccion solo los q todavia no existen (por nombre): se puede correr dos veces sin duplicar
// y si ya hay un "arroz" cargado a mano, no choca con el indice unico de productos
async function insertarFaltantes(coleccion, datos) {
  const existentes = await coleccion.find({}, { projection: { nombre: 1 } }).toArray();
  const yaEstan = new Set(existentes.map((doc) => normalizar(doc.nombre)));
  const faltantes = datos.filter((dato) => !yaEstan.has(normalizar(dato.nombre)));
  if (faltantes.length === 0) return;
  // los timestamps los pone mongoose, aca no hay mongoose: los pongo a mano
  await coleccion.insertMany(faltantes.map((dato) => ({ ...dato, createdAt: FECHA_CARGA, updatedAt: FECHA_CARGA })));
}

export async function up(db) {
  await insertarFaltantes(db.collection("donantes"), DONANTES);
  await insertarFaltantes(db.collection("organizaciones"), ORGANIZACIONES);
  await insertarFaltantes(db.collection("productos"), PRODUCTOS);
}

// borra solo lo q cargo esta migracion: mismo nombre Y la fecha de carga de la migracion
export async function down(db) {
  const borrar = (coleccion, datos) =>
    db.collection(coleccion).deleteMany({ nombre: { $in: datos.map((d) => d.nombre) }, createdAt: FECHA_CARGA });
  await borrar("donantes", DONANTES);
  await borrar("organizaciones", ORGANIZACIONES);
  await borrar("productos", PRODUCTOS);
}
