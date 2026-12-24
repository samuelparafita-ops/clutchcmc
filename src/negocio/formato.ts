import type { Fecha, Perfil } from "./tipos";

const conDecimales = new Intl.NumberFormat("es-ES", {
  style: "currency",
  currency: "EUR",
  useGrouping: "always",
});
const sinDecimales = new Intl.NumberFormat("es-ES", {
  style: "currency",
  currency: "EUR",
  useGrouping: "always",
  maximumFractionDigits: 0,
});

/** 116400 → "1.164 €" */
export const euros = (centimos: number) => sinDecimales.format(centimos / 100);

/** 8917 → "89,17 €"; sin decimales cuando son cero. */
export function eurosExactos(centimos: number): string {
  const redondeado = Math.round(centimos);
  return (redondeado % 100 === 0 ? sinDecimales : conDecimales).format(redondeado / 100);
}

const fecha = (opciones: Intl.DateTimeFormatOptions) => {
  const formato = new Intl.DateTimeFormat("es-ES", { ...opciones, timeZone: "UTC" });
  return (f: Fecha) => formato.format(new Date(`${f}T00:00:00Z`));
};

export const fechaCorta = fecha({ day: "numeric", month: "short", year: "numeric" });
export const fechaLarga = fecha({ day: "numeric", month: "long", year: "numeric" });
export const mesCorto = fecha({ month: "short" });
export const mesLargo = fecha({ month: "long", year: "numeric" });

export const NOMBRE_PERFIL: Record<Perfil, string> = {
  fisio: "Fisioterapeuta",
  readaptador: "Readaptador",
  preparador: "Preparador físico",
  clinica: "Clínica o centro",
};
