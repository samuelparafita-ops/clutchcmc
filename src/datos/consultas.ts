import "server-only";
import { exigirUsuario } from "@/acceso/sesion";
import type { Cliente, Gasto, Incidencia, Ingreso, Liquidacion, Publicacion, Red, Suscripcion, Tarea } from "@/negocio/tipos";
import { base } from "./bd";

/** Toda lectura pasa por aquí, y aquí se comprueba la sesión. */
async function leer<T>(texto: string, valores: unknown[] = []): Promise<T[]> {
  await exigirUsuario();
  return (await base()).consulta<T>(texto, valores);
}

export async function clientes(): Promise<Cliente[]> {
  const [filas, subs] = await Promise.all([
    leer<Omit<Cliente, "suscripciones">>("select * from clientes order by lower(nombre)"),
    leer<Suscripcion & { cliente_id: string }>("select * from suscripciones order by inicio"),
  ]);
  const porCliente = Map.groupBy(subs, (s) => s.cliente_id);
  return filas.map((c) => ({ ...c, suscripciones: porCliente.get(c.id) ?? [] }));
}

export const ingresos = () => leer<Ingreso>("select * from ingresos order by fecha desc, concepto");
export const gastos = () => leer<Gasto>("select * from gastos order by fecha desc, concepto");
export const liquidaciones = () => leer<Liquidacion>("select * from liquidaciones order by fecha desc");
export const publicaciones = (red: Red) =>
  leer<Publicacion>("select * from publicaciones where red = $1 order by fecha, hora, titulo", [red]);
export const tareas = () => leer<Tarea>("select * from tareas order by fecha, hora, titulo");
export const incidencias = () => leer<Incidencia>("select * from incidencias order by abierta desc");
