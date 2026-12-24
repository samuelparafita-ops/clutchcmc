import type { Periodicidad, Plan } from "@/negocio/tipos";

/** Tarifas del manual de marca v1.1, en céntimos y sin IVA. */
export const TARIFAS: Record<Plan, Record<Periodicidad, number>> = {
  basico: { mensual: 65_00, semestral: 330_00, anual: 600_00 },
  pro: { mensual: 97_00, semestral: 535_00, anual: 970_00 },
};

export const MESES: Record<Periodicidad, number> = { mensual: 1, semestral: 6, anual: 12 };

export const NOMBRE_PLAN: Record<Plan, string> = { basico: "Básico", pro: "Pro" };

export const NOMBRE_PERIODICIDAD: Record<Periodicidad, string> = {
  mensual: "Mensual",
  semestral: "Semestral",
  anual: "Anual",
};
