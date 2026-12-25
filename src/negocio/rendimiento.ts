import type { Publicacion } from "./tipos";

/** null cuando falta un dato o no hay nada entre lo que dividir. */
export function ratio(a: number | null, b: number | null): number | null {
  return a === null || b === null || b === 0 ? null : a / b;
}

export const interaccion = (p: Publicacion) => ratio(p.interacciones, p.alcance);
export const ctr = (p: Publicacion) => ratio(p.clics, p.impresiones);
export const costeClic = (p: Publicacion) => ratio(p.inversion, p.clics);
export const costeContacto = (p: Publicacion) => ratio(p.inversion, p.contactos);

type Medida = "inversion" | "impresiones" | "alcance" | "interacciones" | "clics" | "contactos";

/** Suma lo apuntado; null si no hay ni un dato, para no enseñar un cero falso. */
export function suma(lista: Publicacion[], medida: Medida): number | null {
  const datos = lista.map((p) => p[medida]).filter((n) => n !== null);
  return datos.length === 0 ? null : datos.reduce((t, n) => t + n, 0);
}

/** Ratio conjunto usando solo las piezas que tienen los dos datos. */
export function ratioConjunto(lista: Publicacion[], a: Medida, b: Medida): number | null {
  const completas = lista.filter((p) => p[a] !== null && p[b] !== null);
  return ratio(suma(completas, a), suma(completas, b));
}

export function mejor(lista: Publicacion[], valor: (p: Publicacion) => number | null, menos = false): string | null {
  const con = lista.flatMap((p) => {
    const v = valor(p);
    return v === null ? [] : [{ id: p.id, v }];
  });
  if (con.length < 2) return null;
  return con.reduce((m, x) => ((menos ? x.v < m.v : x.v > m.v) ? x : m)).id;
}
