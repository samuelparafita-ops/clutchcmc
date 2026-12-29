import { MESES } from "@/config/tarifas";
import { diasEntre, repeticiones, sumarDias, sumarMeses } from "./fechas";
import type { Cliente, Fecha, Suscripcion } from "./tipos";

export function suscripcionActiva(cliente: Cliente, dia: Fecha): Suscripcion | undefined {
  return cliente.suscripciones.find((s) => s.inicio <= dia && (s.fin === null || s.fin > dia));
}

/** Céntimos al mes, sin redondear: se redondea solo al mostrar. */
export const ingresoMensual = (s: Suscripcion) => s.importe / MESES[s.periodicidad];

export function ingresosRecurrentes(clientes: Cliente[], dia: Fecha): number {
  return clientes.reduce((t, c) => {
    const s = suscripcionActiva(c, dia);
    return t + (s ? ingresoMensual(s) : 0);
  }, 0);
}

export const clientesActivos = (clientes: Cliente[], dia: Fecha) =>
  clientes.filter((c) => suscripcionActiva(c, dia)).length;

export interface Cobro {
  fecha: Fecha;
  importe: number;
}

/** Cobros que tocan a una suscripción hasta `limite` incluido. El día de la baja ya no se cobra. */
export function cobros(s: Suscripcion, limite: Fecha): Cobro[] {
  return repeticiones(s.inicio, MESES[s.periodicidad], limite)
    .filter((fecha) => s.fin === null || fecha < s.fin)
    .map((fecha) => ({ fecha, importe: s.importe }));
}

export const cobrosDeCliente = (c: Cliente, limite: Fecha) => c.suscripciones.flatMap((s) => cobros(s, limite));

/** LTV real: lo facturado al cliente hasta hoy, sin IVA. */
export const facturadoA = (c: Cliente, hoy: Fecha) =>
  cobrosDeCliente(c, hoy).reduce((t, x) => t + x.importe, 0);

/** Periodo ya pagado: desde el último cobro hasta el siguiente. */
export function periodoActual(s: Suscripcion, hoy: Fecha): { desde: Fecha; hasta: Fecha } {
  const pagados = repeticiones(s.inicio, MESES[s.periodicidad], hoy);
  return {
    desde: pagados.at(-1) ?? s.inicio,
    hasta: sumarMeses(s.inicio, Math.max(1, pagados.length) * MESES[s.periodicidad]),
  };
}

/** Si termina para pasar a otro plan, el que le sigue. Sirve para no llamar "baja" a un cambio. */
export const planSiguiente = (c: Cliente, s: Suscripcion) => c.suscripciones.find((x) => x.inicio === s.fin);

export const alta = (c: Cliente): Fecha | undefined => c.suscripciones[0]?.inicio;

const MES_MEDIO = 365.25 / 12;

/**
 * LTV estimado de un cliente medio: cuota mensual media × meses que dura un cliente,
 * donde esa duración es (meses servidos entre todos) ÷ (bajas).
 * Sin bajas no se puede estimar, y se devuelve null.
 */
export function ltvEstimado(clientes: Cliente[], hoy: Fecha): { valor: number; meses: number; bajas: number } | null {
  const activos = clientesActivos(clientes, hoy);
  if (activos === 0) return null;
  let dias = 0;
  let bajas = 0;
  for (const c of clientes) {
    for (const s of c.suscripciones) {
      if (s.inicio > hoy) continue;
      dias += diasEntre(s.inicio, s.fin && s.fin <= hoy ? s.fin : sumarDias(hoy, 1));
    }
    if (c.suscripciones.some((s) => s.inicio <= hoy) && !suscripcionActiva(c, hoy)) bajas += 1;
  }
  if (bajas === 0) return null;
  const meses = dias / MES_MEDIO / bajas;
  return { valor: (ingresosRecurrentes(clientes, hoy) / activos) * meses, meses, bajas };
}

/** Dos suscripciones del mismo cliente no pueden coincidir ni un día. */
export function seSolapan(subs: Pick<Suscripcion, "inicio" | "fin">[]): boolean {
  const orden = subs.toSorted((a, b) => (a.inicio < b.inicio ? -1 : 1));
  return orden.some((s, i) => {
    const siguiente = orden[i + 1];
    return siguiente !== undefined && (s.fin === null || s.fin > siguiente.inicio);
  });
}

export interface MovimientoRecurrente {
  inicio: number;
  altas: number;
  ampliaciones: number;
  reducciones: number;
  bajas: number;
  fin: number;
}

/**
 * Cómo pasa el ingreso recurrente de un día a otro, comparando la cuota de cada cliente en los dos.
 * Quien entra y se va entre medias no cuenta. Reducciones y bajas salen en negativo.
 */
export function movimientoRecurrente(clientes: Cliente[], desde: Fecha, hasta: Fecha): MovimientoRecurrente {
  const m: MovimientoRecurrente = { inicio: 0, altas: 0, ampliaciones: 0, reducciones: 0, bajas: 0, fin: 0 };
  for (const c of clientes) {
    const [a, b] = [suscripcionActiva(c, desde), suscripcionActiva(c, hasta)].map((s) => (s ? ingresoMensual(s) : 0)) as [number, number];
    m.inicio += a;
    m.fin += b;
    if (a === 0) m.altas += b;
    else if (b === 0) m.bajas -= a;
    else if (b > a) m.ampliaciones += b - a;
    else m.reducciones += b - a;
  }
  return m;
}
