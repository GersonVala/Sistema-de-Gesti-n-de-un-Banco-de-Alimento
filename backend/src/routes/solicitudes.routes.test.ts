// tests de /api/solicitudes: el coordinador ve los pedidos de "olvide mi contraseña" y asigna una nueva
import { describe, expect, it, vi } from "vitest";
import request from "supertest";
import { Types } from "mongoose";
import { app } from "../app.js";
import { ROL, Usuario } from "../models/usuario.model.js";
import { SolicitudRestablecimiento } from "../models/solicitud-restablecimiento.model.js";
import { COORDINADOR, VOLUNTARIO } from "../test/tokens.js";

const URL = "/api/solicitudes";

async function crearConSolicitud(email = "ana@mail.com") {
  const usuario = await Usuario.create({ nombre: "Ana Sosa", email, password: "vieja1234", rol: ROL.VOLUNTARIO });
  const solicitud = await SolicitudRestablecimiento.create({ usuario: usuario._id });
  return { usuario, solicitud };
}

const resolver = (id: unknown, password: unknown, como = COORDINADOR) =>
  request(app).post(`${URL}/${id}/resolver`).set("Authorization", como).send({ password });
const login = (email: string, password: string) => request(app).post("/api/auth/login").send({ email, password });

describe("permisos", () => {
  it("sin token 401; el voluntario no puede ni ver ni resolver (403)", async () => {
    const id = new Types.ObjectId();
    expect((await request(app).get(URL)).status).toBe(401);
    expect((await request(app).get(URL).set("Authorization", VOLUNTARIO)).status).toBe(403);
    expect((await resolver(id, "nueva12345", VOLUNTARIO)).status).toBe(403);
  });
});

describe("GET /api/solicitudes", () => {
  it("lista paginado, la mas nueva primero, con el nombre y email del usuario (sin la contraseña)", async () => {
    const { solicitud: vieja } = await crearConSolicitud("ana@mail.com");
    await SolicitudRestablecimiento.updateOne({ _id: vieja._id }, { createdAt: new Date(Date.now() - 60_000) });
    const { solicitud: nueva } = await crearConSolicitud("beto@mail.com");

    const res = await request(app).get(URL).set("Authorization", COORDINADOR);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ total: 2, pagina: 1, limite: 10 });
    expect(res.body.solicitudes.map((s: { _id: string }) => s._id)).toEqual([nueva._id.toString(), vieja._id.toString()]);
    expect(res.body.solicitudes[0]).toMatchObject({ estado: "PENDIENTE", usuario: { nombre: "Ana Sosa", email: "beto@mail.com" } });
    expect(res.body.solicitudes[0].usuario.password).toBeUndefined();
  });

  it("filtra por estado", async () => {
    const { solicitud } = await crearConSolicitud();
    await SolicitudRestablecimiento.create({ usuario: new Types.ObjectId(), estado: "RESUELTA" });

    const res = await request(app).get(`${URL}?estado=PENDIENTE`).set("Authorization", COORDINADOR);
    const mal = await request(app).get(`${URL}?estado=OLVIDADA`).set("Authorization", COORDINADOR);

    expect(res.body.solicitudes.map((s: { _id: string }) => s._id)).toEqual([solicitud._id.toString()]);
    expect(mal.status).toBe(400);
    expect(mal.body.error).toBe("El estado OLVIDADA no existe");
  });
});

describe("POST /api/solicitudes/:id/resolver", () => {
  it("le asigna la contraseña nueva al usuario (hasheada) y marca la solicitud como resuelta", async () => {
    const { usuario, solicitud } = await crearConSolicitud();

    const res = await resolver(solicitud._id, "nueva12345");

    expect(res.status).toBe(200);
    expect(res.body.solicitud.estado).toBe("RESUELTA");
    expect((await login(usuario.email, "nueva12345")).status).toBe(200);
    expect((await login(usuario.email, "vieja1234")).status).toBe(401);
    const guardada = await Usuario.findById(usuario._id).select("+password");
    expect(guardada?.password).not.toBe("nueva12345");
  });

  it("una solicitud ya resuelta no se puede resolver de nuevo (409)", async () => {
    const { usuario, solicitud } = await crearConSolicitud();
    await resolver(solicitud._id, "nueva12345");

    const res = await resolver(solicitud._id, "otra123456");

    expect(res.status).toBe(409);
    expect(res.body.error).toBe("La solicitud ya fue resuelta");
    expect((await login(usuario.email, "nueva12345")).status).toBe(200);
  });

  it.each([
    ["corta", "1234567", "La contraseña tiene que tener al menos 8 caracteres"],
    ["vacia", "", "La contraseña es obligatoria"],
  ])("con una contraseña %s responde 400 y NO toca nada", async (_, password, mensaje) => {
    const { usuario, solicitud } = await crearConSolicitud();

    const res = await resolver(solicitud._id, password);

    expect(res.status).toBe(400);
    expect(res.body.detalles).toEqual([mensaje]);
    expect((await SolicitudRestablecimiento.findById(solicitud._id))?.estado).toBe("PENDIENTE");
    expect((await login(usuario.email, "vieja1234")).status).toBe(200);
  });

  it("si falla al marcar la solicitud, la contraseña tampoco cambia (transaccion)", async () => {
    const { usuario, solicitud } = await crearConSolicitud();
    vi.spyOn(SolicitudRestablecimiento.prototype, "save").mockRejectedValueOnce(new Error("se cayo la base"));

    const res = await resolver(solicitud._id, "nueva12345");

    expect(res.status).toBe(500);
    expect((await login(usuario.email, "vieja1234")).status).toBe(200);
    vi.restoreAllMocks();
  });

  it("404 si la solicitud no existe o si el usuario ya no existe", async () => {
    const huerfana = await SolicitudRestablecimiento.create({ usuario: new Types.ObjectId() });

    const noExiste = await resolver(new Types.ObjectId(), "nueva12345");
    const sinUsuario = await resolver(huerfana._id, "nueva12345");

    expect(noExiste.status).toBe(404);
    expect(noExiste.body.error).toBe("No existe la solicitud");
    expect(sinUsuario.status).toBe(404);
    expect(sinUsuario.body.error).toBe("El usuario de la solicitud ya no existe");
  });
});
