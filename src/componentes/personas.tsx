import { ASIGNACIONES } from "@/config/nombres";
import type { Asignacion } from "@/negocio/tipos";

/** Inicial de cada responsable. El nombre completo va para lectores de pantalla. */
export function Personas({ quien }: { quien: Asignacion }) {
  return (
    <span className="personas" title={ASIGNACIONES[quien]}>
      <span className="oculto">{ASIGNACIONES[quien]}</span>
      {(quien === "ambos" ? (["samu", "fabian"] as const) : [quien]).map((p) => (
        <span key={p} data-persona={p} aria-hidden="true">{ASIGNACIONES[p][0]}</span>
      ))}
    </span>
  );
}
