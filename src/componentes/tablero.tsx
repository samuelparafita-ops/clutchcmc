import { ArrowDown, ArrowUp } from "lucide-react";
import { conSigno, porcentaje } from "@/negocio/formato";

export interface Cifra {
  nombre: string;
  /** null cuando no hay datos con los que calcularla. */
  valor: number | null;
  /** El mismo dato en el periodo anterior; sin él no se compara. */
  antes?: number | null;
  formato: (n: number) => string;
  /** Cómo se dice la diferencia. Por defecto, en porcentaje sobre lo anterior. */
  diferencia?: (n: number) => string;
  /** Qué sentido es buena noticia. Sin él, el cambio no lleva color. */
  mejor?: "sube" | "baja";
  destacada?: boolean;
}

/** Cambio respecto a lo anterior. El signo y la flecha lo dicen sin depender del color. */
export function Variacion({ valor, antes, diferencia, mejor }: Pick<Cifra, "valor" | "antes" | "diferencia" | "mejor">) {
  if (valor === null || antes === null || antes === undefined) return null;
  const cambio = valor - antes;
  if (cambio === 0) return <span className="variacion">Igual</span>;
  if (!diferencia && antes <= 0) return null;
  const sube = cambio > 0;
  const Flecha = sube ? ArrowUp : ArrowDown;
  return (
    <span className="variacion" data-tono={mejor && (sube === (mejor === "sube") ? "bien" : "alerta")}>
      <Flecha size={12} strokeWidth={2.5} aria-hidden="true" />
      {conSigno(diferencia ? cambio : cambio / antes, diferencia ?? porcentaje)}
    </span>
  );
}

/** Cifras clave en una sola pieza, separadas por líneas. */
export function Tablero({ nombre, cifras }: { nombre: string; cifras: Cifra[] }) {
  return (
    <dl className="tablero" aria-label={nombre}>
      {cifras.map((c) => (
        <div key={c.nombre} data-destacada={c.destacada || undefined}>
          <dt>{c.nombre}</dt>
          <dd className="num">{c.valor === null ? "–" : c.formato(c.valor)}</dd>
          <dd className="tablero-pie">
            <Variacion {...c} />
            {c.antes !== undefined && <span>antes {c.antes === null ? "sin datos" : c.formato(c.antes)}</span>}
          </dd>
        </div>
      ))}
    </dl>
  );
}
