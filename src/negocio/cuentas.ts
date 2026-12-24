import { CATEGORIAS } from "@/config/nombres";
import { finDeMes, repeticiones, sumarMeses } from "./fechas";
import { cobrosDeCliente } from "./metricas";
import { dentro, type Tramo } from "./periodos";
import type { Categoria, Cliente, Fecha, Gasto, Ingreso } from "./tipos";

/** Un pago concreto. Un gasto que se repite produce uno por cada vez. */
export interface Apunte {
  gasto: Gasto;
  fecha: Fecha;
}

export function apuntes(gastos: Gasto[], hoy: Fecha): Apunte[] {
  return gastos
    .flatMap((gasto) => {
      if (gasto.repite === "no") return gasto.fecha <= hoy ? [{ gasto, fecha: gasto.fecha }] : [];
      const limite = gasto.repite_hasta && gasto.repite_hasta < hoy ? gasto.repite_hasta : hoy;
      return repeticiones(gasto.fecha, gasto.repite === "mensual" ? 1 : 12, limite).map((fecha) => ({ gasto, fecha }));
    })
    .sort((a, b) => (a.fecha < b.fecha ? 1 : a.fecha > b.fecha ? -1 : 0));
}

/** Lo que cuesta de verdad al negocio: el total menos el IVA. */
export const sinIva = (g: Pick<Gasto, "total" | "iva">) => Math.round((g.total * 100) / (100 + g.iva));

export interface Cuentas {
  suscripciones: number;
  otros: number;
  facturado: number;
  gastado: number;
  beneficio: number;
  /** null cuando no hay facturación con la que comparar. */
  margen: number | null;
  porCategoria: Record<Categoria, number>;
  /** Facturado a clientes que llegaron por un anuncio ÷ gasto en publicidad. */
  roas: number | null;
  porEuroGastado: number | null;
}

export function cuentas(clientes: Cliente[], ingresos: Ingreso[], pagos: Apunte[], tramo: Tramo): Cuentas {
  let suscripciones = 0;
  let deAnuncios = 0;
  for (const c of clientes) {
    const suma = cobrosDeCliente(c, tramo.fin)
      .filter((x) => dentro(x.fecha, tramo))
      .reduce((t, x) => t + x.importe, 0);
    suscripciones += suma;
    if (c.origen.startsWith("anuncio_")) deAnuncios += suma;
  }
  const otros = ingresos.filter((i) => dentro(i.fecha, tramo)).reduce((t, i) => t + i.importe, 0);

  const porCategoria = Object.fromEntries(Object.keys(CATEGORIAS).map((c) => [c, 0])) as Record<Categoria, number>;
  for (const { gasto, fecha } of pagos) if (dentro(fecha, tramo)) porCategoria[gasto.categoria] += sinIva(gasto);

  const facturado = suscripciones + otros;
  const gastado = Object.values(porCategoria).reduce((t, n) => t + n, 0);
  return {
    suscripciones,
    otros,
    facturado,
    gastado,
    beneficio: facturado - gastado,
    margen: facturado > 0 ? (facturado - gastado) / facturado : null,
    porCategoria,
    roas: porCategoria.publicidad > 0 ? deAnuncios / porCategoria.publicidad : null,
    porEuroGastado: gastado > 0 ? facturado / gastado : null,
  };
}

export interface Mes {
  /** Primer día. */
  mes: Fecha;
  facturado: number;
  gastado: number;
}

/** Doce meses que terminan en el de `ultimo`; el mes en curso, hasta hoy. */
export function porMeses(clientes: Cliente[], ingresos: Ingreso[], pagos: Apunte[], ultimo: Fecha, hoy: Fecha): Mes[] {
  return Array.from({ length: 12 }, (_, i) => {
    const mes = sumarMeses(`${ultimo.slice(0, 7)}-01`, i - 11);
    const fin = finDeMes(mes);
    const c = cuentas(clientes, ingresos, pagos, { inicio: mes, fin: fin < hoy ? fin : hoy });
    return { mes, facturado: c.facturado, gastado: c.gastado };
  });
}
