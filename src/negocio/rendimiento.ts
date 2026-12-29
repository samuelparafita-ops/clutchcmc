import type { Publicacion } from "./tipos";

/** null cuando falta un dato o no hay nada entre lo que dividir. */
export function ratio(a: number | null, b: number | null): number | null {
  return a === null || b === null || b === 0 ? null : a / b;
}

export const interaccion = (p: Publicacion) => ratio(p.interacciones, p.alcance);
export const ctr = (p: Publicacion) => ratio(p.clics, p.impresiones);
/** De quien hace clic, cuántos acaban siendo un contacto. */
export const conversion = (p: Publicacion) => ratio(p.contactos, p.clics);
export const costeClic = (p: Publicacion) => ratio(p.inversion, p.clics);
export const costeContacto = (p: Publicacion) => ratio(p.inversion, p.contactos);

export type Medida = "inversion" | "impresiones" | "alcance" | "interacciones" | "clics" | "contactos";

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

/** Sin ningún resultado apuntado. */
export const sinResultados = (p: Publicacion) =>
  p.impresiones === null && p.alcance === null && p.interacciones === null && p.clics === null && p.contactos === null;

/** Ordena por un valor; las piezas que no lo tienen van siempre al final. */
export function ordenar(lista: Publicacion[], valor: (p: Publicacion) => number | string | null, ascendente = false): Publicacion[] {
  return lista.toSorted((a, b) => {
    const [x, y] = [valor(a), valor(b)];
    if (x === y) return a.fecha < b.fecha ? 1 : a.fecha > b.fecha ? -1 : 0;
    if (x === null) return 1;
    if (y === null) return -1;
    return x < y === ascendente ? -1 : 1;
  });
}
