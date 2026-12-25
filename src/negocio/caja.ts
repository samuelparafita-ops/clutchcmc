import type { Apunte } from "./cuentas";
import type { Gasto, Liquidacion, UsuarioId } from "./tipos";

/** Reparte el total al céntimo: el resto del redondeo va a Fabián. */
export function partes(g: Pick<Gasto, "total" | "parte_samu">): Record<UsuarioId, number> {
  const samu = Math.round((g.total * g.parte_samu) / 100);
  return { samu, fabian: g.total - samu };
}

export interface Caja {
  /** Lo que ha pagado cada uno de su bolsillo. */
  puesto: Record<UsuarioId, number>;
  /** Lo que le toca asumir a cada uno. */
  toca: Record<UsuarioId, number>;
  /** Ya devuelto entre socios. */
  devuelto: Record<UsuarioId, number>;
  /** Quién debe a quién. null si están en paz. */
  deuda: { de: UsuarioId; a: UsuarioId; importe: number } | null;
}

export function caja(pagos: Apunte[], liquidaciones: Liquidacion[]): Caja {
  const puesto = { samu: 0, fabian: 0 };
  const toca = { samu: 0, fabian: 0 };
  const devuelto = { samu: 0, fabian: 0 };
  for (const { gasto } of pagos) {
    if (gasto.pagado_por === "empresa") continue;
    puesto[gasto.pagado_por] += gasto.total;
    const p = partes(gasto);
    toca.samu += p.samu;
    toca.fabian += p.fabian;
  }
  for (const l of liquidaciones) devuelto[l.de] += l.importe;
  // A favor de Samu si es positivo: puso más de lo que le tocaba, contando lo devuelto.
  const saldo = puesto.samu - toca.samu + devuelto.samu - devuelto.fabian;
  return {
    puesto,
    toca,
    devuelto,
    deuda:
      saldo === 0
        ? null
        : saldo > 0
          ? { de: "fabian", a: "samu", importe: saldo }
          : { de: "samu", a: "fabian", importe: -saldo },
  };
}
