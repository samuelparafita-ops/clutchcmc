import { describe, expect, it } from "vitest";
import { TARIFAS } from "@/config/tarifas";
import { avisos } from "./avisos";
import { diasEntre, finDeMes, hoyEnMadrid, sumarMeses } from "./fechas";
import { euros, eurosExactos } from "./formato";
import { clientesActivos, evolucion, ingresosRecurrentes, proximaRenovacion, repartoPorTarifa } from "./metricas";
import type { Cliente, Demo, Suscripcion } from "./tipos";

const HOY = "2026-12-24";

const sub = (datos: Partial<Suscripcion> = {}): Suscripcion => ({
  plan: "basico", periodicidad: "mensual", importe: 65_00, inicio: "2026-01-10", fin: null, ...datos,
});
const cli = (id: string, suscripciones: Suscripcion[], cobroFallido = false): Cliente => ({
  id, nombre: id, perfil: "fisio", suscripciones, cobroFallido,
});

describe("fechas", () => {
  it("no se salta de mes al sumar", () => {
    expect(sumarMeses("2026-08-31", 6)).toBe("2027-02-28");
    expect(sumarMeses("2027-08-31", 6)).toBe("2028-02-29");
    expect(sumarMeses("2026-12-24", -11)).toBe("2026-01-24");
  });
  it("calcula fin de mes y días, también con cambio de hora", () => {
    expect(finDeMes("2028-02-03")).toBe("2028-02-29");
    expect(diasEntre("2026-03-28", "2026-03-30")).toBe(2);
  });
  it("usa el día de Madrid", () => {
    expect(hoyEnMadrid(new Date("2026-12-24T23:30:00Z"))).toBe("2026-12-25");
  });
});

describe("ingresos recurrentes", () => {
  it("reparte por meses las tarifas del manual", () => {
    const mensual = (s: Suscripcion) => eurosExactos(ingresosRecurrentes([cli("a", [s])], HOY));
    expect(mensual(sub({ periodicidad: "semestral", importe: TARIFAS.basico.semestral }))).toBe("55\u00a0€");
    expect(mensual(sub({ periodicidad: "anual", importe: TARIFAS.pro.anual }))).toBe("80,83\u00a0€");
    expect(mensual(sub({ periodicidad: "semestral", importe: TARIFAS.pro.semestral }))).toBe("89,17\u00a0€");
  });
  it("no cuenta el día de la baja ni antes del alta", () => {
    const c = [cli("a", [sub({ inicio: "2026-02-01", fin: "2026-05-01" })])];
    expect(["2026-01-31", "2026-02-01", "2026-04-30", "2026-05-01"].map((d) => clientesActivos(c, d))).toEqual([0, 1, 1, 0]);
  });
  it("respeta el histórico tras un cambio de plan", () => {
    const c = [cli("a", [sub({ fin: "2026-12-01" }), sub({ plan: "pro", importe: 97_00, inicio: "2026-12-01" })])];
    const [nov, dic] = evolucion(c, HOY, 2);
    expect(nov).toEqual({ dia: "2026-11-30", ingresos: 65_00, clientes: 1 });
    expect(dic).toEqual({ dia: HOY, ingresos: 97_00, clientes: 1 });
  });
  it("el reparto suma lo mismo que el total", () => {
    const c = [cli("a", [sub()]), cli("b", [sub({ plan: "pro", periodicidad: "anual", importe: 970_00 })])];
    const total = repartoPorTarifa(c, HOY).reduce((t, f) => t + f.ingresos, 0);
    expect(total).toBeCloseTo(ingresosRecurrentes(c, HOY));
  });
});

describe("renovaciones", () => {
  it("da la siguiente, posterior a hoy, y vuelve al día original", () => {
    expect(proximaRenovacion(sub({ inicio: "2026-11-24" }), HOY)).toBe("2027-01-24");
    expect(proximaRenovacion(sub({ inicio: "2026-01-31" }), "2026-02-28")).toBe("2026-03-31");
  });
});

describe("avisos", () => {
  const demo = (id: string, resto: Pick<Demo, "estado" | "fecha">, solicitada = "2026-12-01") =>
    ({ id, nombre: id, perfil: "fisio", solicitada, ...resto }) as Demo;

  it("ordena cobros, demos y renovaciones, y omite lo que no urge", () => {
    const semestral = { periodicidad: "semestral", importe: 330_00 } as const;
    const lista = avisos(
      [
        cli("renueva", [sub({ ...semestral, inicio: "2026-07-01" })]),
        cli("lejos", [sub({ ...semestral, inicio: "2026-08-01" })]),
        cli("falla", [sub()], true),
        cli("baja", [sub({ fin: "2026-06-01" })], true),
      ],
      [
        demo("reciente", { estado: "por_agendar", fecha: null }, "2026-12-23"),
        demo("espera", { estado: "por_agendar", fecha: null }, "2026-12-22"),
        demo("pasada", { estado: "agendada", fecha: "2026-12-20" }),
        demo("futura", { estado: "agendada", fecha: "2026-12-24" }),
        demo("ganada", { estado: "ganada", fecha: "2026-12-01" }),
      ],
      HOY,
    );
    expect(lista.map((a) => a.nombre)).toEqual(["falla", "pasada", "espera", "renueva"]);
    expect(lista[3]?.detalle).toBe("Renueva el plan semestral en 8 días");
  });
});

it("escribe las cifras en formato español", () => {
  expect(euros(1164_00)).toBe("1.164\u00a0€");
});
