import type { Fecha } from "./tipos";

const DIA_MS = 86_400_000;

function aUtc(fecha: Fecha): Date {
  return new Date(`${fecha}T00:00:00Z`);
}

function aFecha(date: Date): Fecha {
  return date.toISOString().slice(0, 10);
}

export function diasEntre(desde: Fecha, hasta: Fecha): number {
  return Math.round((aUtc(hasta).getTime() - aUtc(desde).getTime()) / DIA_MS);
}

export function finDeMes(fecha: Fecha): Fecha {
  const d = aUtc(fecha);
  return aFecha(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)));
}

/** Suma meses sin saltarse de mes: 31 de agosto + 6 = 28 (o 29) de febrero. */
export function sumarMeses(fecha: Fecha, meses: number): Fecha {
  const d = aUtc(fecha);
  const destino = aFecha(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + meses, 1)));
  const ultimo = finDeMes(destino);
  const mismoDia = `${destino.slice(0, 8)}${fecha.slice(8)}`;
  return mismoDia < ultimo ? mismoDia : ultimo;
}

/** Fecha de hoy en España, sea cual sea la zona horaria del servidor. */
export function hoyEnMadrid(ahora = new Date()): Fecha {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Madrid",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(ahora);
}
