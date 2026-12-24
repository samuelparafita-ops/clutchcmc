import { CATEGORIAS_SOPORTE, ESTADOS_INCIDENCIA, GRAVEDADES } from "@/config/nombres";
import type { Incidencia } from "./tipos";

/** Lo que manda el bot en cada aviso. */
export type AvisoBot = Pick<
  Incidencia,
  "referencia" | "estado" | "gravedad" | "categoria" | "apartado" | "titulo" | "resumen" | "solucion" | "correo" | "dispositivo" | "version"
> & { momento: string; abierta: string };

const TEXTOS = {
  referencia: 100, titulo: 160, apartado: 60, resumen: 1000, solucion: 1000, correo: 200, dispositivo: 120, version: 40,
} as const;
const OBLIGATORIOS = ["referencia", "titulo"];
const LISTAS = { estado: ESTADOS_INCIDENCIA, gravedad: GRAVEDADES, categoria: CATEGORIAS_SOPORTE };
const ISO = /^20\d{2}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,9})?(Z|[+-]\d{2}:\d{2})$/;
const MARGEN_RELOJ = 5 * 60_000;

/**
 * Comprueba un aviso del bot. Un campo que no esté en la lista lo invalida entero: así una
 * conversación completa, que puede llevar datos de salud, no se guarda ni por error.
 */
export function leerAviso(cuerpo: unknown, ahora = Date.now()): { aviso: AvisoBot } | { errores: Record<string, string> } {
  if (typeof cuerpo !== "object" || cuerpo === null || Array.isArray(cuerpo)) return { errores: { cuerpo: "Tiene que ser un objeto JSON." } };
  const datos = cuerpo as Record<string, unknown>;
  // Sin prototipo, para que un campo llamado __proto__ también cuente como error.
  const errores: Record<string, string> = Object.create(null);
  const aviso: Record<string, string> = {};

  for (const campo of Object.keys(datos)) {
    if (campo !== "momento" && campo !== "abierta" && !Object.hasOwn(TEXTOS, campo) && !Object.hasOwn(LISTAS, campo)) errores[campo] = "Campo no admitido.";
  }
  for (const [campo, max] of Object.entries(TEXTOS)) {
    const v = datos[campo] ?? "";
    if (typeof v !== "string") errores[campo] = "Tiene que ser texto.";
    else if (v.includes("\0")) errores[campo] = "Contiene caracteres no válidos.";
    else if (v.trim().length > max) errores[campo] = `Máximo ${max} caracteres.`;
    else if (!v.trim() && OBLIGATORIOS.includes(campo)) errores[campo] = "Es obligatorio.";
    else aviso[campo] = v.trim();
  }
  for (const [campo, opciones] of Object.entries(LISTAS)) {
    const v = datos[campo];
    if (typeof v !== "string" || !Object.hasOwn(opciones, v)) errores[campo] = `Tiene que ser uno de: ${Object.keys(opciones).join(", ")}.`;
    else aviso[campo] = v;
  }
  const instante = (v: unknown) => (typeof v === "string" && ISO.test(v) ? Date.parse(v) : NaN);
  const FORMATO = "Tiene que ser una fecha ISO con zona horaria, como 2027-01-15T09:30:00Z.";
  const momento = instante(datos.momento);
  const abierta = datos.abierta === undefined ? momento : instante(datos.abierta);
  if (Number.isNaN(momento)) errores.momento = FORMATO;
  else if (momento > ahora + MARGEN_RELOJ) errores.momento = "Está en el futuro.";
  else aviso.momento = new Date(momento).toISOString();
  if (datos.abierta !== undefined && Number.isNaN(abierta)) errores.abierta = FORMATO;
  else if (abierta > momento) errores.abierta = "No puede ser posterior a momento.";
  else if (!Number.isNaN(abierta)) aviso.abierta = new Date(abierta).toISOString();

  return Object.keys(errores).length > 0 ? { errores } : { aviso: aviso as unknown as AvisoBot };
}

export interface CifrasSoporte {
  pendientes: number;
  escaladas: number;
  /** Del periodo: abiertas, y de las ya resueltas, cuántas cerró el bot solo. */
  nuevas: number;
  resueltas: number;
  porBot: number;
  /** Mediana en minutos: una incidencia eterna no la deforma. */
  minutos: number | null;
}

export function cifras(incidencias: Incidencia[], desde: Date): CifrasSoporte {
  const nuevas = incidencias.filter((i) => i.abierta >= desde);
  const resueltas = nuevas.filter((i) => i.resuelta !== null);
  const tiempos = resueltas.map((i) => (i.resuelta!.getTime() - i.abierta.getTime()) / 60_000).sort((a, b) => a - b);
  const mitad = tiempos.length / 2;
  return {
    pendientes: incidencias.filter((i) => i.estado !== "resuelta").length,
    escaladas: incidencias.filter((i) => i.estado === "escalada").length,
    nuevas: nuevas.length,
    resueltas: resueltas.length,
    porBot: resueltas.filter((i) => i.resuelta_por === "bot").length,
    minutos: tiempos.length === 0 ? null : (tiempos[Math.floor(mitad)]! + tiempos[Math.ceil(mitad) - 1]!) / 2,
  };
}

const PESO = { alta: 0, media: 1, baja: 2 };

/** Primero lo que espera a una persona, después por gravedad y por antigüedad. */
export function porUrgencia(a: Incidencia, b: Incidencia): number {
  return (
    Number(b.estado === "escalada") - Number(a.estado === "escalada") ||
    PESO[a.gravedad] - PESO[b.gravedad] ||
    a.abierta.getTime() - b.abierta.getTime()
  );
}
