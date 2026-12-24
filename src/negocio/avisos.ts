import { UMBRALES } from "@/config/avisos";
import { diasEntre } from "./fechas";
import { proximaRenovacion, suscripcionActiva } from "./metricas";
import type { Cliente, Demo, Fecha } from "./tipos";

export interface Aviso {
  id: string;
  tipo: "cobro" | "demo" | "renovacion";
  nombre: string;
  detalle: string;
  ruta: string;
}

const dias = (n: number) => (n === 1 ? "1 día" : `${n} días`);

function cuando(n: number): string {
  if (n === 0) return "hoy";
  return n === 1 ? "mañana" : `en ${n} días`;
}

/** Lo que necesita una decisión, de más a menos urgente. */
export function avisos(clientes: Cliente[], demos: Demo[], hoy: Fecha): Aviso[] {
  const activos = clientes.flatMap((cliente) => {
    const suscripcion = suscripcionActiva(cliente, hoy);
    return suscripcion ? [{ cliente, suscripcion }] : [];
  });

  const cobros = activos
    .filter(({ cliente }) => cliente.cobroFallido)
    .map(({ cliente }): Aviso => ({
      id: `cobro-${cliente.id}`,
      tipo: "cobro",
      nombre: cliente.nombre,
      detalle: "Último cobro fallido",
      ruta: "/clientes?ver=cobro",
    }));

  const deDemos = demos.flatMap((demo): (Aviso & { espera: number })[] => {
    const base = { id: `demo-${demo.id}`, tipo: "demo" as const, nombre: demo.nombre, ruta: "/demos" };
    if (demo.estado === "por_agendar") {
      const espera = diasEntre(demo.solicitada, hoy);
      if (espera >= UMBRALES.demoSinAgendarDias)
        return [{ ...base, espera, detalle: `Pidió demo hace ${dias(espera)} y no tiene fecha` }];
    }
    if (demo.estado === "agendada" && demo.fecha < hoy) {
      const espera = diasEntre(demo.fecha, hoy);
      return [{ ...base, espera, detalle: `La demo era hace ${dias(espera)}: falta anotar el resultado` }];
    }
    if (demo.estado === "hecha") {
      const espera = diasEntre(demo.fecha, hoy);
      if (espera >= UMBRALES.demoSinRespuestaDias)
        return [{ ...base, espera, detalle: `Demo hecha hace ${dias(espera)}, sin respuesta` }];
    }
    return [];
  });
  deDemos.sort((a, b) => b.espera - a.espera);

  const renovaciones = activos
    .filter(({ suscripcion }) => suscripcion.periodicidad !== "mensual" && suscripcion.fin === null)
    .map(({ cliente, suscripcion }) => ({
      cliente,
      suscripcion,
      faltan: diasEntre(hoy, proximaRenovacion(suscripcion, hoy)),
    }))
    .filter(({ faltan }) => faltan <= UMBRALES.renovacionEnDias)
    .sort((a, b) => a.faltan - b.faltan)
    .map(({ cliente, suscripcion, faltan }): Aviso => ({
      id: `renovacion-${cliente.id}`,
      tipo: "renovacion",
      nombre: cliente.nombre,
      detalle: `Renueva el plan ${suscripcion.periodicidad} ${cuando(faltan)}`,
      ruta: "/clientes",
    }));

  return [...cobros, ...deDemos.map(({ espera: _, ...aviso }) => aviso), ...renovaciones];
}
