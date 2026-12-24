import type { Fecha } from "./tipos";

const conDecimales = new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR", useGrouping: "always" });
const sinDecimales = new Intl.NumberFormat("es-ES", {
  style: "currency", currency: "EUR", useGrouping: "always", maximumFractionDigits: 0,
});
const entero = new Intl.NumberFormat("es-ES", { useGrouping: "always", maximumFractionDigits: 0 });
const decimal = new Intl.NumberFormat("es-ES", { useGrouping: "always", maximumFractionDigits: 2 });
const conPorcentaje = new Intl.NumberFormat("es-ES", { style: "percent", maximumFractionDigits: 1 });

/** Sin el "-0" que deja redondear cantidades negativas mínimas. */
const limpio = (n: number) => (Object.is(n, -0) ? 0 : n);

/** 116400 → "1.164 €" */
export const euros = (centimos: number) => sinDecimales.format(limpio(Math.round(centimos / 100)));

/** 8917 → "89,17 €"; sin decimales cuando son cero. */
export function eurosExactos(centimos: number): string {
  const redondeado = limpio(Math.round(centimos));
  return (redondeado % 100 === 0 ? sinDecimales : conDecimales).format(redondeado / 100);
}

export const numero = (n: number) => entero.format(n);
/** 3.456 → "3,46×" */
export const veces = (n: number) => `${decimal.format(n)}×`;
/** 0.081 → "8,1 %" */
export const porcentaje = (n: number) => conPorcentaje.format(n);
/** 4850 → "48,50", para rellenar un campo. */
export const paraCampo = (centimos: number) =>
  centimos % 100 === 0 ? String(centimos / 100) : (centimos / 100).toFixed(2).replace(".", ",");

export const cuenta = (n: number, uno: string, varios: string) => `${numero(n)} ${n === 1 ? uno : varios}`;

const fecha = (opciones: Intl.DateTimeFormatOptions) => {
  const formato = new Intl.DateTimeFormat("es-ES", { ...opciones, timeZone: "UTC" });
  return (f: Fecha) => formato.format(new Date(`${f}T00:00:00Z`));
};

export const fechaCorta = fecha({ day: "numeric", month: "short", year: "numeric" });
export const diaMes = fecha({ day: "numeric", month: "short" });
export const diaLargo = fecha({ weekday: "long", day: "numeric", month: "long" });
export const mesCorto = fecha({ month: "short" });
export const mesLargo = fecha({ month: "long", year: "numeric" });

export const mayuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
