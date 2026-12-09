// todo lo de autenticacion: ingresar y crear cuenta
// (cuando haya JWT aca tambien van saveToken / getToken / clearToken, como en el apunte de React)

// lo q completa la persona en el login
export interface DatosLogin {
  email: string;
  password: string;
}

// lo q se manda para crear una cuenta. el rol NO va: el back siempre crea VOLUNTARIO
// (si el front pudiera elegir el rol, cualquiera se registraria como coordinador)
export interface DatosRegistro {
  nombre: string;
  email: string;
  password: string;
}

// PENDIENTE: el back todavia no tiene POST /api/auth/login
// cuando este, aca va la llamada a la api y se guarda el token. por ahora no hace nada
export async function iniciarSesion(_datos: DatosLogin): Promise<void> {}

// PENDIENTE: el back todavia no tiene POST /api/auth/recuperar
// la idea: se guarda una solicitud y un coordinador la ve y le asigna una contraseña nueva
// el back tiene q responder igual exista o no el email (asi nadie puede averiguar q emails estan registrados)
export async function solicitarRestablecimiento(_email: string): Promise<void> {}

// PENDIENTE: el back todavia no tiene POST /api/auth/registro
// cuando este, aca va la llamada a la api. por ahora no hace nada
export async function registrarUsuario(_datos: DatosRegistro): Promise<void> {}
