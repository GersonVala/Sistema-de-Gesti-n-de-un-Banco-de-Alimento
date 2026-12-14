# Banco de Alimentos · Fundación SI

Sistema de gestión para un banco de alimentos: registra **donaciones** con sus lotes, calcula el **stock** disponible y lo que está por vencer, arma **entregas** a comedores y merenderos usando primero lo que vence antes, y organiza **campañas** de recolección con voluntarios. Cada donación puede quedar registrada en la campaña en la que se recibió, así se sabe cuánto junta cada colecta.

Trabajo Final de Programación III. Stack MERN con TypeScript.

## Cómo levantarlo (camino rápido)

> Necesitás **Node.js 20 o más nuevo** y una base de **MongoDB Atlas** (gratis). Atlas hace falta porque las donaciones y las entregas usan **transacciones**, y Mongo solo las permite en un *replica set*: un `mongod` local común no alcanza.

1. **Instalá las dependencias**
   ```bash
   cd backend && npm install
   cd ../frontend && npm install
   ```
2. **Creá los dos `.env`** copiando los de ejemplo y completándolos (ver [Variables de entorno](#variables-de-entorno))
   ```bash
   cp backend/.env.example backend/.env
   cp frontend/.env.example frontend/.env
   ```
3. **Cargá los datos iniciales** con las migraciones
   ```bash
   cd backend && npm run migrar
   ```
4. **Levantá el back y el front**, cada uno en su terminal
   ```bash
   cd backend && npm run dev     # http://localhost:3000
   cd frontend && npm run dev    # http://localhost:5173
   ```
5. **Entrá** a `http://localhost:5173` con el email y la contraseña del coordinador que pusiste en `backend/.env`.

## Variables de entorno

| Archivo | Variable | Para qué | Obligatoria |
|---|---|---|---|
| `backend/.env` | `MONGO_URI` | Cadena de conexión de Atlas | Sí |
| | `JWT_SECRET` | Clave con la que se firman los tokens | Sí |
| | `JWT_EXPIRES_IN` | Cuánto dura una sesión | No (8h) |
| | `PORT` | Puerto de la API | No (3000) |
| | `COORDINADOR_NOMBRE` | Nombre del coordinador inicial | Solo para migrar |
| | `COORDINADOR_EMAIL` | Email del coordinador inicial | Solo para migrar |
| | `COORDINADOR_PASSWORD` | Contraseña inicial: 8 caracteres o más, con letras y números | Solo para migrar |
| `frontend/.env` | `VITE_API_URL` | Dirección de la API, por ejemplo `http://localhost:3000/api` | Sí |

Los `.env` no se suben al repositorio: tienen claves. Si falta una variable obligatoria, la app no arranca y dice cuál falta.

## Migraciones (datos iniciales)

Se corren en orden con `npm run migrar`, desde `backend/`. Se pueden correr dos veces sin duplicar nada.

| Migración | Qué carga |
|---|---|
| `crear-coordinador-inicial` | El primer coordinador, con los datos de `COORDINADOR_*` |
| `datos-ejemplo-catalogos` | 14 donantes, 6 organizaciones y 15 productos |
| `datos-ejemplo-donaciones` | 8 donaciones con sus lotes |
| `datos-ejemplo-entregas` | Entregas entregadas, canceladas y pendientes |
| `datos-ejemplo-campanias` | Campañas finalizadas, en curso y próximas |

Las fechas de los datos de ejemplo son **relativas al día en que se migra**, así siempre hay lotes por vencer, entregas pendientes y campañas en curso para mostrar.

| Comando | Qué hace |
|---|---|
| `npm run migrar` | Aplica las migraciones pendientes |
| `npm run migrar:estado` | Muestra cuáles están aplicadas |
| `npm run migrar:deshacer` | Deshace la última (borra solo lo que cargó esa migración) |

## Roles

| Rol | Qué puede hacer |
|---|---|
| **Coordinador** | Todo: panel, catálogos, entregas, campañas, gestión de usuarios (alta y cambio de rol) y solicitudes de contraseña |
| **Voluntario** | Ver catálogos, stock y entregas, cargar donantes y donaciones, y ver solo las campañas donde está asignado |

Quien se registra desde la pantalla de registro entra siempre como **voluntario**. Un coordinador puede crear usuarios con cualquier rol desde **Usuarios**, en el menú de su cuenta.

## Documentación de la API

Está en [`docs/postman/banco-de-alimentos.postman_collection.json`](docs/postman/banco-de-alimentos.postman_collection.json): **40 pedidos en 12 carpetas**, uno por cada ruta, con un ejemplo de cuerpo y qué rol lo puede usar.

1. En Postman: **Import** y elegí el archivo.
2. En las variables de la colección, completá `email` y `password`.
3. Ejecutá **Auth → Login**: guarda el token y todos los demás pedidos lo usan solos.
4. Los pedidos de crear guardan el id que devuelven, así que la colección se puede correr entera, en orden (**Run collection**).

Todos los errores responden `{ "error": "mensaje" }`, con el código que corresponde:

| Código | Cuándo |
|---|---|
| 400 | Datos inválidos (el mensaje dice cuál) |
| 401 | Sin sesión o con un token vencido |
| 403 | La sesión no tiene el rol necesario |
| 404 | No existe |
| 409 | Conflicto: email repetido, stock insuficiente, algo en uso que no se puede borrar (por ejemplo, una campaña que ya recibió donaciones) |

## Tests

| Dónde | Comando | Qué prueba |
|---|---|---|
| `backend/` | `npm test` | Todas las rutas con supertest, contra una base en memoria (no toca Atlas) |
| `backend/` | `npm run coverage` | Lo mismo, con el reporte de cobertura en `backend/coverage/` (mínimo exigido: 90%) |
| `frontend/` | `npm test` | Pantallas y componentes con Testing Library, con el back simulado |
| `frontend/` | `npm run lint` | Revisión de estilo y errores comunes con oxlint |

La primera vez, los tests del back descargan un MongoDB para usar en memoria, así que tardan un poco más.

## Estructura

```
backend/
  src/
    routes/        qué URL existe y qué rol la puede usar
    controllers/   lee el pedido y arma la respuesta
    services/      las reglas del negocio (FEFO, transacciones, permisos)
    models/        los esquemas de Mongoose
    middleware/    autenticación, roles y manejo de errores
  migrations/      datos iniciales (migrate-mongo)
  logs/            errores.log y app.log (se crean al usar la app)
frontend/
  src/
    routes/        una pantalla por ruta
    components/    las piezas reutilizables
    services/      las llamadas a la API
    hooks/         lógica compartida entre pantallas
docs/
  postman/         la colección de la API
```

## Tecnologías

| | |
|---|---|
| **Frontend** | React 19, TypeScript, Vite, Ant Design, React Router, Axios, Day.js |
| **Backend** | Node.js, Express 5, TypeScript, Mongoose, JWT, bcrypt, Winston |
| **Base de datos** | MongoDB Atlas |
| **Tests** | Vitest, Supertest, Testing Library, mongodb-memory-server |
