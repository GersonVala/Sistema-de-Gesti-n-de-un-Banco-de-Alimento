// las fechas de calendario (ingreso, vencimiento) vienen del back a las 00:00 UTC
// en Argentina (UTC-3) eso es el dia ANTERIOR a las 21 hs: si se formatea con la hora local, se ve un dia menos
import { afterEach, describe, expect, it, vi } from "vitest";
import dayjs from "dayjs";
import { formatearFechaCorta, textoHoy, textoMes, partesDeFecha, aFechaApi, deFechaApi, diasHasta, formatearFecha, formatearFechaHora } from "./fechas";

afterEach(() => {
  vi.useRealTimers();
});

describe("formatearFecha", () => {
  it("muestra el mismo dia q guardo el back, sin correrlo por el huso horario", () => {
    expect(formatearFecha("2026-11-20T00:00:00.000Z")).toBe("20/11/2026");
  });

  it("siempre con dos cifras en el dia y el mes (dd/mm/aaaa), asi las columnas quedan parejas", () => {
    expect(formatearFecha("2027-01-05T00:00:00.000Z")).toBe("05/01/2027");
  });
});

describe("diasHasta", () => {
  // las 23 hs del 9/12 en Argentina (en UTC ya es 10/12): "hoy" tiene q ser el 9
  it.each([
    ["2026-12-09T00:00:00.000Z", 0],
    ["2026-12-10T00:00:00.000Z", 1],
    ["2026-12-16T00:00:00.000Z", 7],
    ["2026-12-08T00:00:00.000Z", -1],
  ])("para %s da %i, contando desde el dia de hoy en Argentina", (fecha, dias) => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-10T02:00:00.000Z"));

    expect(diasHasta(fecha)).toBe(dias);
  });
});

describe("aFechaApi", () => {
  it("convierte la fecha elegida en un DatePicker al formato q espera el back", () => {
    expect(aFechaApi(dayjs("2027-06-30"))).toBe("2027-06-30");
  });
});

describe("deFechaApi", () => {
  // al editar, el DatePicker tiene q mostrar el MISMO dia q guardo el back (no el anterior por el huso horario)
  it("una fecha del back (00:00 UTC) vuelve como ese mismo dia en el calendario", () => {
    const fecha = deFechaApi("2026-12-20T00:00:00.000Z");

    expect(fecha.format("DD/MM/YYYY")).toBe("20/12/2026");
    expect(aFechaApi(fecha)).toBe("2026-12-20");
  });
});

describe("formatearFechaHora", () => {
  // un MOMENTO (ej cuando se pidio algo) se muestra con la hora de Argentina, no la de UTC
  it("01:30 UTC del 11/12 son las 22:30 del 10/12 en Argentina", () => {
    expect(formatearFechaHora("2026-12-11T01:30:00.000Z")).toBe("10/12/2026 22:30");
  });
});

describe("partesDeFecha", () => {
  it("dia y mes cortos de una fecha de calendario (sin correrla por el huso horario)", () => {
    expect(partesDeFecha("2020-07-01T00:00:00.000Z")).toEqual({ dia: "1", mes: "jul" });
    expect(partesDeFecha("2026-12-25T00:00:00.000Z")).toEqual({ dia: "25", mes: "dic" });
  });
});

describe("textoMes", () => {
  it("un mes \"AAAA-MM\" corto para el eje del grafico y largo para leerlo entero", () => {
    expect(textoMes("2026-07", "corto")).toBe("Jul");
    expect(textoMes("2026-07", "largo")).toBe("Julio 2026");
    expect(textoMes("2027-01", "largo")).toBe("Enero 2027");
  });
});

describe("textoHoy", () => {
  it("el dia de hoy en Argentina, para el saludo del panel", () => {
    expect(textoHoy(new Date("2026-12-10T15:00:00Z"))).toBe("Jueves 10 de diciembre");
  });

  it("a las 23 hs de Argentina sigue siendo el mismo dia (aunque en UTC ya sea el siguiente)", () => {
    expect(textoHoy(new Date("2026-12-11T02:00:00Z"))).toBe("Jueves 10 de diciembre");
  });
});

describe("formatearFechaCorta", () => {
  const hoy = new Date("2026-12-10T15:00:00Z");

  it("del año actual: dia y mes corto ('8 dic')", () => {
    expect(formatearFechaCorta("2026-12-08T00:00:00.000Z", hoy)).toBe("8 dic");
  });

  it("de otro año le suma el año, asi no se confunde", () => {
    expect(formatearFechaCorta("2025-12-08T00:00:00.000Z", hoy)).toBe("8 dic 2025");
  });
});
