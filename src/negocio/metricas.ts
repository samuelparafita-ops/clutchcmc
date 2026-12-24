import { MESES, NOMBRE_PERIODICIDAD, NOMBRE_PLAN } from "@/config/tarifas";
import { finDeMes, sumarMeses } from "./fechas";
import type { Cliente, Fecha, Periodicidad, Plan, Suscripcion } from "./tipos";

export function suscripcionActiva(cliente: Cliente, dia: Fecha): Suscripcion | undefined {
  return cliente.suscripciones.find((s) => s.inicio <= dia && (s.fin === null || s.fin > dia));
}

/** Céntimos al mes, sin redondear: se redondea solo al mostrar. */
export function ingresoMensual(s: Suscripcion): number {
  return s.importe / MESES[s.periodicidad];
}

function activas(clientes: Cliente[], dia: Fecha): Suscripcion[] {
  return clientes.flatMap((c) => suscripcionActiva(c, dia) ?? []);
}

export function clientesActivos(clientes: Cliente[], dia: Fecha): number {
  return activas(clientes, dia).length;
}

export function ingresosRecurrentes(clientes: Cliente[], dia: Fecha): number {
  return activas(clientes, dia).reduce((total, s) => total + ingresoMensual(s), 0);
}

export interface PuntoMes {
  /** Último día del mes, u hoy en el mes en curso. */
  dia: Fecha;
  ingresos: number;
  clientes: number;
}

/** Los últimos `meses` meses; el último es el mes en curso, a día de hoy. */
export function evolucion(clientes: Cliente[], hoy: Fecha, meses = 12): PuntoMes[] {
  return Array.from({ length: meses }, (_, i) => {
    const atras = meses - 1 - i;
    const dia = atras === 0 ? hoy : finDeMes(sumarMeses(hoy, -atras));
    return {
      dia,
      ingresos: ingresosRecurrentes(clientes, dia),
      clientes: clientesActivos(clientes, dia),
    };
  });
}

/** Fecha del próximo cobro, siempre posterior a hoy. */
export function proximaRenovacion(s: Suscripcion, hoy: Fecha): Fecha {
  let periodos = 1;
  let fecha = sumarMeses(s.inicio, MESES[s.periodicidad]);
  while (fecha <= hoy) {
    periodos += 1;
    fecha = sumarMeses(s.inicio, periodos * MESES[s.periodicidad]);
  }
  return fecha;
}

export interface FilaReparto {
  plan: Plan;
  periodicidad: Periodicidad;
  clientes: number;
  ingresos: number;
}

export function repartoPorTarifa(clientes: Cliente[], dia: Fecha): FilaReparto[] {
  const vigentes = activas(clientes, dia);
  return (Object.keys(NOMBRE_PLAN) as Plan[]).flatMap((plan) =>
    (Object.keys(NOMBRE_PERIODICIDAD) as Periodicidad[]).map((periodicidad) => {
      const grupo = vigentes.filter((s) => s.plan === plan && s.periodicidad === periodicidad);
      return {
        plan,
        periodicidad,
        clientes: grupo.length,
        ingresos: grupo.reduce((t, s) => t + ingresoMensual(s), 0),
      };
    }),
  );
}
