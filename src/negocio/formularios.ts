import type { Fecha } from "./tipos";

export interface Resultado {
  ok?: true;
  /** Un mensaje por campo. */
  errores?: Record<string, string>;
  /** Algo que no es culpa de un campo concreto. */
  aviso?: string;
}

const MAX_CENTIMOS = 1_000_000_00;

/** "1.164,50", "1164.5" o "65 €" → céntimos. null si no se entiende. */
export function leerEuros(texto: string): number | null {
  let t = texto.replace(/[\s€\u00a0]/g, "");
  if (/^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(t)) t = t.replaceAll(".", "");
  t = t.replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(t)) return null;
  const centimos = Math.round(Number(t) * 100);
  return centimos <= MAX_CENTIMOS ? centimos : null;
}

export function esFecha(texto: string): boolean {
  if (!/^20\d{2}-\d{2}-\d{2}$/.test(texto)) return false;
  const d = new Date(`${texto}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === texto;
}

export const esId = (texto: string) => /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(texto);

/** Lee un formulario campo a campo y junta todos los errores, para enseñarlos a la vez. */
export class Lector {
  private errores: Record<string, string> = {};
  constructor(private datos: FormData) {}

  get fallos(): Resultado | null {
    return Object.keys(this.errores).length > 0 ? { errores: this.errores } : null;
  }

  error(campo: string, mensaje: string): void {
    this.errores[campo] ??= mensaje;
  }

  private crudo(campo: string): string {
    const v = this.datos.get(campo);
    return typeof v === "string" ? v.trim() : "";
  }

  texto(campo: string, { max = 120, obligatorio = false } = {}): string {
    const v = this.crudo(campo);
    if (obligatorio && !v) this.error(campo, "Escribe este dato.");
    if (v.length > max) this.error(campo, `Máximo ${max} caracteres.`);
    return v;
  }

  secreto(campo: string, minimo: number): string {
    const v = this.datos.get(campo);
    const clave = typeof v === "string" ? v : "";
    if (!clave) this.error(campo, "Escribe este dato.");
    else if (clave.length < minimo) this.error(campo, `Usa al menos ${minimo} caracteres.`);
    else if (clave.length > 200) this.error(campo, "Máximo 200 caracteres.");
    return clave;
  }

  opcion<T extends string>(campo: string, opciones: Record<T, string>): T {
    const v = this.crudo(campo);
    if (!Object.hasOwn(opciones, v)) this.error(campo, "Elige una opción.");
    return v as T;
  }

  fecha(campo: string): Fecha {
    const v = this.crudo(campo);
    if (!esFecha(v)) this.error(campo, "Elige una fecha.");
    return v;
  }

  /** Para lo ya cobrado o pagado: con fecha futura no aparecería en ninguna cuenta. */
  fechaPasada(campo: string, hoy: Fecha): Fecha {
    const v = this.fecha(campo);
    if (v > hoy) this.error(campo, "Es una fecha futura. Apúntalo el día que se pague.");
    return v;
  }

  fechaOpcional(campo: string): Fecha | null {
    return this.crudo(campo) ? this.fecha(campo) : null;
  }

  hora(campo: string): string {
    const v = this.crudo(campo).slice(0, 5);
    if (v && !/^([01]\d|2[0-3]):[0-5]\d$/.test(v)) this.error(campo, "Escribe la hora como 09:30.");
    return v;
  }

  euros(campo: string, { cero = false } = {}): number {
    const v = leerEuros(this.crudo(campo));
    if (v === null) this.error(campo, "Escribe un importe, por ejemplo 65 o 48,40.");
    else if (v === 0 && !cero) this.error(campo, "El importe tiene que ser mayor que cero.");
    return v ?? 0;
  }

  eurosOpcional(campo: string): number | null {
    return this.crudo(campo) ? this.euros(campo, { cero: true }) : null;
  }

  entero(campo: string, max = 1_000_000_000): number {
    const v = this.crudo(campo).replaceAll(".", "");
    if (!/^\d{1,10}$/.test(v) || Number(v) > max) {
      this.error(campo, max < 1000 ? `Escribe un número de 0 a ${max}.` : "Escribe un número entero.");
      return 0;
    }
    return Number(v);
  }

  enteroOpcional(campo: string): number | null {
    return this.crudo(campo) ? this.entero(campo) : null;
  }

  enlace(campo: string): string {
    const v = this.texto(campo, { max: 500 });
    if (v && !/^https?:\/\/\S+$/i.test(v)) this.error(campo, "Pega el enlace completo, con https://.");
    return v;
  }

  marcado(campo: string): boolean {
    return this.datos.get(campo) === "on";
  }

  /** null al crear; el identificador al editar. */
  id(campo = "id"): string | null {
    const v = this.crudo(campo);
    if (!v) return null;
    if (!esId(v)) this.error(campo, "No se encuentra.");
    return v;
  }
}
