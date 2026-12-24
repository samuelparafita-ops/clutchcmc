/**
 * DATOS INVENTADOS. No hay ningún cliente ni contacto real aquí.
 * Este repositorio no debe contener nunca datos reales de clientes.
 */
import { TARIFAS } from "@/config/tarifas";
import type { Cliente, Demo, Fecha, Perfil, Periodicidad, Plan } from "@/negocio/tipos";
import type { OrigenDatos } from "./origen";

function cliente(
  numero: number,
  nombre: string,
  perfil: Perfil,
  plan: Plan,
  periodicidad: Periodicidad,
  inicio: Fecha,
  extra: { fin?: Fecha; cobroFallido?: boolean } = {},
): Cliente {
  return {
    id: `c${numero}`,
    nombre: `${nombre} Ejemplo ${numero}`,
    perfil,
    suscripciones: [
      { plan, periodicidad, importe: TARIFAS[plan][periodicidad], inicio, fin: extra.fin ?? null },
    ],
    cobroFallido: extra.cobroFallido ?? false,
  };
}

const clientes: Cliente[] = [
  cliente(1, "Clínica", "clinica", "pro", "anual", "2026-01-05"),
  cliente(2, "Fisio", "fisio", "basico", "mensual", "2026-01-19"),
  cliente(3, "Readaptador", "readaptador", "basico", "mensual", "2026-02-09", { fin: "2026-07-09" }),
  cliente(4, "Preparador", "preparador", "pro", "mensual", "2026-03-02"),
  cliente(5, "Fisio", "fisio", "basico", "anual", "2026-03-23"),
  cliente(6, "Clínica", "clinica", "pro", "mensual", "2026-04-13"),
  cliente(7, "Readaptador", "readaptador", "basico", "semestral", "2026-05-11"),
  cliente(8, "Fisio", "fisio", "basico", "mensual", "2026-06-01", { cobroFallido: true }),
  cliente(9, "Preparador", "preparador", "pro", "semestral", "2026-07-02"),
  cliente(10, "Clínica", "clinica", "pro", "anual", "2026-09-07"),
  cliente(11, "Fisio", "fisio", "basico", "mensual", "2026-09-21"),
  cliente(12, "Readaptador", "readaptador", "pro", "mensual", "2026-10-05"),
  cliente(13, "Fisio", "fisio", "basico", "mensual", "2026-10-19", { fin: "2026-12-19" }),
  cliente(14, "Clínica", "clinica", "pro", "mensual", "2026-11-09"),
  cliente(15, "Preparador", "preparador", "basico", "anual", "2026-11-23"),
  cliente(16, "Clínica", "clinica", "pro", "semestral", "2026-12-03"),
  cliente(17, "Fisio", "fisio", "basico", "mensual", "2026-12-14"),
];

const demos: Demo[] = [
  { id: "d1", nombre: "Clínica Demo 1", perfil: "clinica", solicitada: "2026-12-18", estado: "por_agendar", fecha: null },
  { id: "d2", nombre: "Fisio Demo 2", perfil: "fisio", solicitada: "2026-12-23", estado: "por_agendar", fecha: null },
  { id: "d3", nombre: "Preparador Demo 3", perfil: "preparador", solicitada: "2026-12-17", estado: "agendada", fecha: "2026-12-29" },
  { id: "d4", nombre: "Readaptador Demo 4", perfil: "readaptador", solicitada: "2026-12-21", estado: "agendada", fecha: "2027-01-07" },
  { id: "d5", nombre: "Clínica Demo 5", perfil: "clinica", solicitada: "2026-12-09", estado: "hecha", fecha: "2026-12-16" },
  { id: "d6", nombre: "Fisio Demo 6", perfil: "fisio", solicitada: "2026-12-04", estado: "ganada", fecha: "2026-12-10" },
  { id: "d7", nombre: "Preparador Demo 7", perfil: "preparador", solicitada: "2026-11-25", estado: "perdida", fecha: "2026-12-02" },
];

export const origenEjemplo: OrigenDatos = {
  esEjemplo: true,
  // Fecha fija para que el ejemplo no envejezca. Un origen real usará hoyEnMadrid().
  hoy: () => "2026-12-24",
  clientes: async () => clientes,
  demos: async () => demos,
};
