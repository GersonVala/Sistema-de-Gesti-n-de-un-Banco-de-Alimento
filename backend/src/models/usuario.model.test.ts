// tests del modelo Usuario contra la base en memoria
// prueban 2 cosas: q la contraseña se guarde hasheada y q los mensajes de validacion esten en español
import { describe, expect, it } from "vitest";
import mongoose from "mongoose";
import { ROL, Usuario } from "./usuario.model.js";

const datosValidos = { nombre: "Ana Pérez", email: "ana@mail.com", password: "clave1234", rol: ROL.VOLUNTARIO };

// la password tiene select:false, asi q para leerla en el test la pido con select("+password")
async function buscarConPassword(id: mongoose.Types.ObjectId) {
  return Usuario.findById(id).select("+password").orFail();
}

describe("Usuario: contraseña hasheada", () => {
  it("no guarda la contraseña tal cual sino un hash de bcrypt", async () => {
    // Act
    const creado = await Usuario.create(datosValidos);

    // Assert
    const guardado = await buscarConPassword(creado._id);
    expect(guardado.password).not.toBe("clave1234");
    // todos los hash de bcrypt empiezan con $2b$ (version) y 10$ (el costo)
    expect(guardado.password).toMatch(/^\$2b\$10\$/);
  });

  it("compararPassword da true con la contraseña correcta y false con otra", async () => {
    const creado = await Usuario.create(datosValidos);
    const guardado = await buscarConPassword(creado._id);

    expect(await guardado.compararPassword("clave1234")).toBe(true);
    expect(await guardado.compararPassword("otraClave99")).toBe(false);
  });

  it("si edito otro campo no vuelve a hashear la contraseña", async () => {
    // Arrange: creo el usuario y lo traigo con la password
    const creado = await Usuario.create(datosValidos);
    const usuario = await buscarConPassword(creado._id);

    // Act: cambio solo el nombre y guardo
    usuario.nombre = "Ana María Pérez";
    await usuario.save();

    // Assert: la contraseña original tiene q seguir funcionando
    const releido = await buscarConPassword(creado._id);
    expect(await releido.compararPassword("clave1234")).toBe(true);
  });
});

describe("Usuario: mensajes de validacion en español", () => {
  // it.each corre el mismo test con cada fila de la tabla: [campo, valor q le pongo, mensaje esperado]
  it.each([
    ["nombre", undefined, "El nombre es obligatorio"],
    ["email", undefined, "El email es obligatorio"],
    ["email", "ana-sin-arroba", "El email no es válido"],
    ["password", undefined, "La contraseña es obligatoria"],
    ["password", "corta1", "La contraseña tiene que tener al menos 8 caracteres"],
    ["rol", undefined, "El rol es obligatorio"],
    ["rol", "ADMIN", "El rol ADMIN no existe"],
  ])("%s = %s -> %s", async (campo, valor, mensaje) => {
    // Arrange: parto de datos validos y piso solo el campo q quiero probar
    const usuario = new Usuario({ ...datosValidos, [campo]: valor });

    // Act: validate() tira el error de validacion (sin guardar nada)
    const error = await usuario.validate().catch((e: unknown) => e);

    // Assert
    expect(error).toBeInstanceOf(mongoose.Error.ValidationError);
    expect((error as mongoose.Error.ValidationError).errors[campo]?.message).toBe(mensaje);
  });
});
