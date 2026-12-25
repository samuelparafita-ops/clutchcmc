/** "/caja" + { nuevo: "gasto", p: undefined } → "/caja?nuevo=gasto" */
export function ruta(base: string, parametros: Record<string, string | undefined> = {}): string {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(parametros)) if (v) q.set(k, v);
  const texto = q.toString();
  return texto ? `${base}?${texto}` : base;
}

/** Un parámetro repetido en la dirección cuenta como ausente. */
export const uno = (v: string | string[] | undefined) => (typeof v === "string" ? v : undefined);
