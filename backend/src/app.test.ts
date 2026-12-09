// tests de integracion de la app: supertest le hace pedidos a la app SIN levantar el server
// (por eso app.ts y index.ts estan separados: aca importo la app pero nunca hago listen)
import { describe, expect, it } from "vitest";
import request from "supertest";
import { app } from "./app.js";

// cada test sigue AAA: Arrange (preparo), Act (ejecuto), Assert (verifico)
describe("GET /api/health", () => {
  it("responde 200 con status ok", async () => {
    // Act
    const res = await request(app).get("/api/health");

    // Assert
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: "ok" });
  });
});

describe("errores generales de la app", () => {
  it("responde 404 con el mensaje si la ruta no existe", async () => {
    const res = await request(app).get("/api/noexiste");

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: "No existe la ruta GET /api/noexiste" });
  });

  it("responde 400 si el body no es un JSON valido", async () => {
    // Arrange + Act: mando un JSON roto a proposito (le falta cerrar la llave)
    const res = await request(app)
      .post("/api/health")
      .set("Content-Type", "application/json")
      .send("{nombre:");

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: "El cuerpo del pedido no es un JSON válido" });
  });
});
