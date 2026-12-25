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

export const inicioDeMes = (fecha: Fecha): Fecha => `${fecha.slice(0, 7)}-01`;

export function sumarDias(fecha: Fecha, dias: number): Fecha {
  return aFecha(new Date(aUtc(fecha).getTime() + dias * DIA_MS));
}

/** Días que enseña una rejilla mensual: semanas completas, de lunes a domingo. */
export function rejilla(mes: Fecha): Fecha[] {
  const primero = inicioDeMes(mes);
  const desplazamiento = (aUtc(primero).getUTCDay() + 6) % 7;
  const inicio = sumarDias(primero, -desplazamiento);
  const semanas = Math.ceil((desplazamiento + Number(finDeMes(mes).slice(8))) / 7);
  return Array.from({ length: semanas * 7 }, (_, i) => sumarDias(inicio, i));
}

/** Fechas de algo que empieza en `desde` y se repite cada `meses`, hasta `limite` incluido. */
export function repeticiones(desde: Fecha, meses: number, limite: Fecha): Fecha[] {
  const fechas: Fecha[] = [];
  for (let i = 0, f = desde; f <= limite; f = sumarMeses(desde, ++i * meses)) fechas.push(f);
  return fechas;
}
