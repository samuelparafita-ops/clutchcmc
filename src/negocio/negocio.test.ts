import { describe, expect, it } from "vitest";
import { caja, partes } from "./caja";
import { apuntes, captacion, cuentas, movimientos, porMeses, sinIva } from "./cuentas";
import { diasEntre, finDeMes, hoyEnMadrid, rejilla, sumarMeses } from "./fechas";
import { esFecha, Lector, leerEuros } from "./formularios";
import { conSigno, duracion, euros, eurosExactos, paraCampo, puntos } from "./formato";
import { cobros, facturadoA, ingresosRecurrentes, ltvEstimado, movimientoRecurrente, periodoActual, seSolapan } from "./metricas";
import { comparable, desplazar, leerPeriodo } from "./periodos";
import { conversion, ordenar, ratioConjunto, sinResultados, suma } from "./rendimiento";
import { cifras, leerAviso, porUrgencia } from "./soporte";
import type { Cliente, Gasto, Incidencia, Liquidacion, Publicacion, Suscripcion } from "./tipos";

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

describe("detalle de facturación", () => {
  const pro = { plan: "pro" as const, importe: 97_00 };
  it("explica cada euro que cambia el recurrente, y siempre cuadra", () => {
    const clientes = [
      cli([sub({ inicio: "2026-12-05" })]),
      cli([sub({ fin: "2026-12-10" })]),
      cli([sub({ fin: "2026-12-10" }), sub({ ...pro, inicio: "2026-12-10" })]),
      cli([sub({ ...pro, fin: "2026-12-10" }), sub({ inicio: "2026-12-10" })]),
      cli([sub({ inicio: "2026-12-02", fin: "2026-12-20" })]),
    ];
    const m = movimientoRecurrente(clientes, "2026-11-30", HOY);
    expect(m).toEqual({ inicio: 227_00, altas: 65_00, ampliaciones: 32_00, reducciones: -32_00, bajas: -65_00, fin: 227_00 });
    expect(m.inicio + m.altas + m.ampliaciones + m.reducciones + m.bajas).toBe(m.fin);
    expect(m.fin).toBe(ingresosRecurrentes(clientes, HOY));
  });
  it("el libro suma lo mismo que las cuentas", () => {
    const clientes = [cli([sub()]), cli([sub({ periodicidad: "anual", importe: 600_00, inicio: "2026-12-03" })])];
    const ingresos = [{ id: "i", fecha: "2026-12-04", concepto: "i", importe: 180_00 }];
    const gastos = [gasto(), gasto({ id: "g2", fecha: "2026-10-15", repite: "mensual" }), gasto({ id: "g3", fecha: "2027-01-02" })];
    const libro = movimientos(clientes, ingresos, gastos, DICIEMBRE);
    const c = cuentas(clientes, ingresos, apuntes(gastos, HOY), DICIEMBRE);
    expect(libro.reduce((t, m) => t + m.importe, 0)).toBe(c.beneficio);
    expect(libro.map((m) => m.fecha)).toEqual(["2026-12-15", "2026-12-10", "2026-12-04", "2026-12-03", "2026-12-01"]);
    // Hacia delante: lo que se repite y lo ya apuntado.
    expect(movimientos(clientes, ingresos, gastos, { inicio: "2026-12-25", fin: "2027-01-23" }).map((m) => m.importe)).toEqual([-100_00, 65_00, -100_00]);
  });
  it("cada mes lleva su cierre", () => {
    const meses = porMeses([cli([sub({ fin: "2026-12-10" })])], [], [], HOY, HOY);
    expect(meses.length).toBe(12);
    expect(meses.slice(-2).map((m) => [m.activos, m.recurrente])).toEqual([[1, 65_00], [0, 0]]);
  });
  it("calcula el coste de captar solo con quien llega por un anuncio", () => {
    const clientes = [cli([sub({ inicio: "2026-12-02" })], "anuncio_instagram"), cli([sub({ inicio: "2026-12-03" })]), cli([sub()], "anuncio_linkedin"), cli([])];
    expect(captacion(clientes, 80_00, DICIEMBRE)).toEqual({ nuevos: 2, deAnuncio: 1, coste: 80_00 });
    expect(captacion([], 80_00, DICIEMBRE).coste).toBeNull();
  });
  it("escribe los cambios con su signo", () => {
    expect(conSigno(120_00, euros).replace(/\s/g, " ")).toBe("+120 €");
    expect([conSigno(-0.312, puntos), conSigno(0, puntos)]).toEqual(["-31,2 pt", "0 pt"]);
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

describe("histórico de marketing", () => {
  const p = (id: string, clics: number | null, contactos: number | null = null) =>
    ({ id, fecha: `2026-12-0${id}`, clics, contactos, impresiones: null, alcance: null, interacciones: null }) as Publicacion;
  it("calcula la conversión de clic a contacto", () => {
    expect([conversion(p("1", 40, 3)), conversion(p("1", 0, 3)), conversion(p("1", null, 3))]).toEqual([0.075, null, null]);
  });
  it("ordena en los dos sentidos y deja al final lo que no tiene dato", () => {
    const lista = [p("1", 5), p("2", null), p("3", 9), p("4", 5)];
    const orden = (asc: boolean) => ordenar(lista, (x) => x.clics, asc).map((x) => x.id).join("");
    expect([orden(false), orden(true)]).toEqual(["3412", "4132"]);
  });
  it("un cero apuntado es un resultado", () => {
    expect([sinResultados(p("1", null)), sinResultados(p("1", 0))]).toEqual([true, false]);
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

describe("soporte", () => {
  const AHORA = Date.parse("2026-12-24T12:00:00Z");
  const aviso = { referencia: "r1", momento: "2026-12-24T12:00:00+01:00", estado: "abierta", gravedad: "alta", categoria: "error", titulo: " No abre " };
  const errores = (d: unknown) => { const r = leerAviso(d, AHORA); return "errores" in r ? Object.keys(r.errores) : []; };

  it("acepta un aviso mínimo y pasa la hora a UTC", () => {
    expect(leerAviso(aviso, AHORA)).toMatchObject({ aviso: { titulo: "No abre", resumen: "", momento: "2026-12-24T11:00:00.000Z" } });
  });
  it("rechaza la conversación y cualquier campo de más", () => {
    expect(errores({ ...aviso, conversacion: ["hola"] })).toEqual(["conversacion"]);
    expect(errores(JSON.parse('{"__proto__":1}'))).toContain("__proto__");
  });
  it("señala cada campo que está mal", () => {
    expect(errores({ ...aviso, referencia: "", estado: "toString", gravedad: 3, momento: "2026-12-24", resumen: "x".repeat(1001) }).sort())
      .toEqual(["estado", "gravedad", "momento", "referencia", "resumen"]);
    expect(errores({ ...aviso, momento: "2026-12-24T12:06:00Z" })).toEqual(["momento"]);
    expect(errores({ ...aviso, abierta: "2026-12-24T11:00:01Z" })).toEqual(["abierta"]);
    for (const malo of [null, [], "hola", 3]) expect(errores(malo)).toEqual(["cuerpo"]);
  });

  const inc = (d: Partial<Incidencia>) => ({ estado: "abierta", gravedad: "baja", resuelta: null, resuelta_por: null, abierta: new Date(AHORA), ...d }) as Incidencia;
  const tras = (min: number, por: Incidencia["resuelta_por"]) => inc({ estado: "resuelta", resuelta: new Date(AHORA + min * 60_000), resuelta_por: por });
  it("cuenta lo pendiente siempre y el resto solo en el periodo", () => {
    const vieja = inc({ estado: "escalada", abierta: new Date(AHORA - 90 * 86_400_000) });
    expect(cifras([vieja, tras(10, "bot"), tras(20, "samu"), tras(9000, "bot")], new Date(AHORA - 1)))
      .toEqual({ pendientes: 1, escaladas: 1, nuevas: 3, resueltas: 3, porBot: 2, minutos: 20 });
    expect(cifras([tras(10, "bot"), tras(20, "bot")], new Date(0)).minutos).toBe(15);
    expect(cifras([], new Date(0)).minutos).toBeNull();
  });
  it("pone delante lo que espera a una persona", () => {
    const orden = [inc({ id: "a", gravedad: "alta" }), inc({ id: "b", estado: "escalada" }), inc({ id: "c", estado: "escalada", gravedad: "alta" })];
    expect(orden.toSorted(porUrgencia).map((i) => i.id)).toEqual(["c", "b", "a"]);
  });
  it("escribe duraciones legibles", () => {
    expect([0, 45, 60, 95, 2880].map(duracion)).toEqual(["1 min", "45 min", "1 h", "1 h 35 min", "2 días"]);
  });
});
