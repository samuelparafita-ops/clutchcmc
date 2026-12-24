import { describe, expect, it } from "vitest";
import { caja, partes } from "./caja";
import { apuntes, cuentas, sinIva } from "./cuentas";
import { diasEntre, finDeMes, hoyEnMadrid, rejilla, sumarMeses } from "./fechas";
import { esFecha, Lector, leerEuros } from "./formularios";
import { euros, eurosExactos, paraCampo } from "./formato";
import { cobros, facturadoA, ingresosRecurrentes, ltvEstimado, periodoActual, seSolapan } from "./metricas";
import { comparable, desplazar, leerPeriodo } from "./periodos";
import { ratioConjunto, suma } from "./rendimiento";
import type { Cliente, Gasto, Liquidacion, Publicacion, Suscripcion } from "./tipos";

const HOY = "2026-12-24";
const DICIEMBRE = { inicio: "2026-12-01", fin: HOY };

const sub = (d: Partial<Suscripcion> = {}): Suscripcion => ({
  id: "s", plan: "basico", periodicidad: "mensual", importe: 65_00, inicio: "2026-01-10", fin: null, ...d,
});
const cli = (suscripciones: Suscripcion[], origen: Cliente["origen"] = "organico"): Cliente => ({
  id: "c", nombre: "c", perfil: "fisio", contacto: "", correo: "", telefono: "", ciudad: "", origen,
  profesionales: null, atletas: null, notas: "", cobro_fallido: false, suscripciones,
});
const gasto = (d: Partial<Gasto> = {}): Gasto => ({
  id: "g", fecha: "2026-12-01", concepto: "g", proveedor: "", categoria: "otros", total: 121_00, iva: 21,
  pagado_por: "empresa", parte_samu: 50, repite: "no", repite_hasta: null, ...d,
});

describe("fechas y periodos", () => {
  it("no se salta de mes al sumar", () => {
    expect(sumarMeses("2026-08-31", 6)).toBe("2027-02-28");
    expect(sumarMeses("2026-12-24", -11)).toBe("2026-01-24");
    expect(finDeMes("2028-02-03")).toBe("2028-02-29");
    expect(diasEntre("2026-03-28", "2026-03-30")).toBe(2);
  });
  it("usa el día de Madrid", () => {
    expect(hoyEnMadrid(new Date("2026-12-24T23:30:00Z"))).toBe("2026-12-25");
  });
  it("la rejilla va de lunes a domingo y cubre el mes", () => {
    const d = rejilla("2026-12-15");
    expect([d[0], d.at(-1), d.length]).toEqual(["2026-11-30", "2027-01-03", 35]);
    expect(rejilla("2027-02-01")).toHaveLength(28);
  });
  it("lee, desplaza y corrige periodos", () => {
    expect(leerPeriodo("2026-T4", HOY)).toMatchObject({ inicio: "2026-10-01", fin: "2026-12-31" });
    expect(leerPeriodo("2026", HOY)).toMatchObject({ inicio: "2026-01-01", fin: "2026-12-31" });
    expect(leerPeriodo("2026-13", HOY).clave).toBe("2026-12");
    expect(desplazar(leerPeriodo("2027-T1", HOY), -1).clave).toBe("2026-T4");
  });
  it("compara un mes a medias con el mismo punto del anterior", () => {
    expect(comparable(leerPeriodo("2026-12", HOY), HOY)).toEqual({ inicio: "2026-11-01", fin: "2026-11-24", aMedias: true });
    expect(comparable(leerPeriodo("2026-03", "2026-03-30"), "2026-03-30").fin).toBe("2026-02-28");
    expect(comparable(leerPeriodo("2026-11", HOY), HOY)).toEqual({ inicio: "2026-10-01", fin: "2026-10-31", aMedias: false });
  });
});

describe("suscripciones", () => {
  it("reparte por meses las tarifas largas", () => {
    expect(ingresosRecurrentes([cli([sub({ periodicidad: "semestral", importe: 330_00 })])], HOY)).toBe(55_00);
  });
  it("cobra el día del alta y nunca el de la baja", () => {
    expect(cobros(sub({ inicio: "2026-10-31", fin: "2026-12-31" }), "2027-06-01").map((c) => c.fecha))
      .toEqual(["2026-10-31", "2026-11-30"]);
  });
  it("suma el LTV a través de un cambio de plan", () => {
    const c = cli([
      sub({ inicio: "2026-10-10", fin: "2026-12-10" }),
      sub({ plan: "pro", importe: 97_00, inicio: "2026-12-10" }),
    ]);
    expect(facturadoA(c, HOY)).toBe(65_00 * 2 + 97_00);
  });
  it("da el periodo pagado y vuelve al día original", () => {
    expect(periodoActual(sub({ inicio: "2026-11-24" }), HOY)).toEqual({ desde: "2026-12-24", hasta: "2027-01-24" });
    expect(periodoActual(sub({ inicio: "2026-01-31" }), "2026-02-28")).toEqual({ desde: "2026-02-28", hasta: "2026-03-31" });
  });
  it("no estima el LTV sin bajas, y con bajas usa la duración media", () => {
    expect(ltvEstimado([cli([sub()])], HOY)).toBeNull();
    const r = ltvEstimado([cli([sub({ inicio: "2025-12-25" })]), cli([sub({ inicio: "2025-12-25", fin: "2026-12-24" })])], HOY)!;
    expect(r.bajas).toBe(1);
    expect(r.meses).toBeCloseTo(24, 0);
  });
  it("detecta suscripciones que coinciden", () => {
    expect(seSolapan([sub({ inicio: "2026-02-01" }), sub({ inicio: "2026-01-01", fin: "2026-02-01" })])).toBe(false);
    expect(seSolapan([sub({ inicio: "2026-01-01" }), sub({ inicio: "2026-02-01" })])).toBe(true);
  });
});

describe("facturación", () => {
  it("quita el IVA", () => {
    expect(sinIva(gasto())).toBe(100_00);
    expect(sinIva(gasto({ total: 48_40, iva: 0 }))).toBe(48_40);
  });
  it("repite gastos hasta hoy o hasta su fin", () => {
    const fechas = (g: Gasto) => apuntes([g], HOY).map((a) => a.fecha);
    expect(fechas(gasto({ fecha: "2026-10-24", repite: "mensual" }))).toEqual(["2026-12-24", "2026-11-24", "2026-10-24"]);
    expect(fechas(gasto({ fecha: "2026-10-24", repite: "mensual", repite_hasta: "2026-11-30" }))).toHaveLength(2);
    expect(fechas(gasto({ fecha: "2026-12-25" }))).toEqual([]);
  });
  it("calcula beneficio, margen y ROAS solo con clientes de anuncios", () => {
    const c = cuentas(
      [cli([sub({ inicio: "2026-11-10", importe: 200_00 })], "anuncio_instagram"), cli([sub({ inicio: "2026-12-02", importe: 100_00 })])],
      [{ id: "i", fecha: "2026-12-05", concepto: "Formación", importe: 100_00 }],
      apuntes([gasto(), gasto({ categoria: "publicidad", total: 50_00, iva: 0 })], HOY),
      DICIEMBRE,
    );
    expect(c).toMatchObject({ suscripciones: 300_00, otros: 100_00, facturado: 400_00, gastado: 150_00, beneficio: 250_00, margen: 0.625, roas: 4 });
  });
  it("no inventa ratios sin datos", () => {
    expect(cuentas([], [], [], DICIEMBRE)).toMatchObject({ margen: null, roas: null, porEuroGastado: null });
  });
});

describe("caja interna", () => {
  const pagos = (...g: Gasto[]) => apuntes(g, HOY);
  const liq = (de: "samu" | "fabian", importe: number): Liquidacion => ({ id: "l", fecha: HOY, de, importe, nota: "" });

  it("reparte al céntimo", () => {
    expect(partes({ total: 10_01, parte_samu: 50 })).toEqual({ samu: 5_01, fabian: 5_00 });
  });
  it("ignora lo que paga la empresa y compensa lo de cada uno", () => {
    const c = caja(pagos(gasto({ pagado_por: "samu", total: 100_00 }), gasto({ pagado_por: "fabian", total: 40_00 }), gasto({ total: 999_00 })), []);
    expect(c.puesto).toEqual({ samu: 100_00, fabian: 40_00 });
    expect(c.deuda).toEqual({ de: "fabian", a: "samu", importe: 30_00 });
  });
  it("respeta repartos distintos", () => {
    expect(caja(pagos(gasto({ pagado_por: "fabian", total: 100_00, parte_samu: 100 })), []).deuda)
      .toEqual({ de: "samu", a: "fabian", importe: 100_00 });
  });
  it("salda la deuda, y si se paga de más se da la vuelta", () => {
    const g = pagos(gasto({ pagado_por: "samu", total: 100_00 }));
    expect(caja(g, [liq("fabian", 50_00)]).deuda).toBeNull();
    expect(caja(g, [liq("fabian", 60_00)]).deuda).toEqual({ de: "samu", a: "fabian", importe: 10_00 });
  });
});

describe("rendimiento", () => {
  const pub = (d: Partial<Publicacion>) =>
    ({ inversion: null, impresiones: null, alcance: null, interacciones: null, clics: null, contactos: null, ...d }) as Publicacion;
  it("distingue cero de sin datos, y no mezcla piezas incompletas", () => {
    expect(suma([pub({}), pub({})], "alcance")).toBeNull();
    expect(suma([pub({ alcance: 0 }), pub({})], "alcance")).toBe(0);
    expect(ratioConjunto([pub({ alcance: 100, interacciones: 10 }), pub({ interacciones: 500 })], "interacciones", "alcance")).toBe(0.1);
  });
});

describe("formularios", () => {
  it("entiende importes escritos en español", () => {
    const casos = { "65": 6500, "48,4": 4840, "1.164,50 €": 116450, "1.164": 116400, "12.50": 1250, "1164.5": 116450 };
    for (const [texto, esperado] of Object.entries(casos)) expect(leerEuros(texto), texto).toBe(esperado);
    for (const malo of ["", "abc", "-5", "1,2,3", "1.16.4", "12,345", "99999999"]) expect(leerEuros(malo), malo).toBeNull();
  });
  it("rechaza fechas que no existen", () => {
    expect(["2026-02-30", "2026-2-3", "", "2028-02-29"].map(esFecha)).toEqual([false, false, false, true]);
  });
  it("junta los errores de todos los campos", () => {
    const f = new Lector(new FormData());
    f.texto("nombre", { obligatorio: true });
    f.fecha("inicio");
    f.opcion("plan", { basico: "", pro: "" });
    expect(Object.keys(f.fallos!.errores!)).toEqual(["nombre", "inicio", "plan"]);
  });
  it("no acepta como opción nombres heredados de Object", () => {
    const d = new FormData();
    d.set("plan", "toString");
    const f = new Lector(d);
    f.opcion("plan", { basico: "" });
    expect(f.fallos).not.toBeNull();
  });
});

it("escribe las cifras en formato español", () => {
  expect(euros(1164_00)).toBe("1.164\u00a0€");
  expect(euros(-20)).toBe("0\u00a0€");
  expect(eurosExactos(89_17)).toBe("89,17\u00a0€");
  expect(leerEuros(paraCampo(1164_50))).toBe(1164_50);
});
