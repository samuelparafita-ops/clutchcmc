import { diasEntre, finDeMes, sumarDias, sumarMeses } from "./fechas";
import { mayuscula, mesLargo } from "./formato";
import type { Fecha } from "./tipos";

export type TipoPeriodo = "mes" | "trimestre" | "ano";

export interface Periodo {
  tipo: TipoPeriodo;
  /** Como va en la dirección: "2026-12", "2026-T4" o "2026". */
  clave: string;
  nombre: string;
  inicio: Fecha;
  /** Último día, incluido. */
  fin: Fecha;
}

const MESES_DE: Record<TipoPeriodo, number> = { mes: 1, trimestre: 3, ano: 12 };

export function periodoDe(tipo: TipoPeriodo, dia: Fecha): Periodo {
  const ano = dia.slice(0, 4);
  const mes = Number(dia.slice(5, 7));
  const primero = tipo === "mes" ? mes : tipo === "trimestre" ? Math.floor((mes - 1) / 3) * 3 + 1 : 1;
  const inicio = `${ano}-${String(primero).padStart(2, "0")}-01`;
  const t = (primero - 1) / 3 + 1;
  return {
    tipo,
    clave: tipo === "mes" ? inicio.slice(0, 7) : tipo === "trimestre" ? `${ano}-T${t}` : ano,
    nombre: tipo === "mes" ? mayuscula(mesLargo(inicio)) : tipo === "trimestre" ? `Trimestre ${t} de ${ano}` : ano,
    inicio,
    fin: finDeMes(sumarMeses(inicio, MESES_DE[tipo] - 1)),
  };
}

/** Lo que llegue mal escrito en la dirección se convierte en el mes de hoy. */
export function leerPeriodo(clave: unknown, hoy: Fecha): Periodo {
  const texto = typeof clave === "string" ? clave : "";
  const m = /^(20\d{2})(?:-(0[1-9]|1[0-2])|-T([1-4]))?$/.exec(texto);
  if (!m) return periodoDe("mes", hoy);
  if (m[2]) return periodoDe("mes", `${m[1]}-${m[2]}-01`);
  if (m[3]) return periodoDe("trimestre", `${m[1]}-${String(Number(m[3]) * 3).padStart(2, "0")}-01`);
  return periodoDe("ano", `${m[1]}-01-01`);
}

export function desplazar(p: Periodo, cuantos: number): Periodo {
  return periodoDe(p.tipo, sumarMeses(p.inicio, cuantos * MESES_DE[p.tipo]));
}

export interface Tramo {
  inicio: Fecha;
  fin: Fecha;
}

/** Del periodo, lo que ya ha pasado. */
export const hastaHoy = (p: Periodo, hoy: Fecha): Tramo => ({ inicio: p.inicio, fin: p.fin < hoy ? p.fin : hoy });

/** El periodo anterior; si el actual está a medias, solo hasta el mismo punto. */
export function comparable(p: Periodo, hoy: Fecha): Tramo & { aMedias: boolean } {
  const previo = desplazar(p, -1);
  if (hoy >= p.fin) return { inicio: previo.inicio, fin: previo.fin, aMedias: false };
  const corte = sumarDias(previo.inicio, Math.max(0, diasEntre(p.inicio, hoy)));
  return { inicio: previo.inicio, fin: corte < previo.fin ? corte : previo.fin, aMedias: true };
}

export const dentro = (f: Fecha, t: Tramo) => f >= t.inicio && f <= t.fin;
