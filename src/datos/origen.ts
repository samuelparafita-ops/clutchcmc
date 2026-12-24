import "server-only";
import type { Cliente, Demo, Fecha } from "@/negocio/tipos";
import { origenEjemplo } from "./ejemplo";

/**
 * De dónde salen los datos. Para conectar la fuente real, crea otro objeto que
 * cumpla esta interfaz y cámbialo abajo: las pantallas no se tocan.
 */
export interface OrigenDatos {
  /** Si es true, el panel avisa en todas las pantallas de que son inventados. */
  esEjemplo: boolean;
  hoy(): Fecha;
  clientes(): Promise<Cliente[]>;
  demos(): Promise<Demo[]>;
}

export const origen: OrigenDatos = origenEjemplo;
