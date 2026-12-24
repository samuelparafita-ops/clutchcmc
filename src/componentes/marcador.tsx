import type { ReactNode } from "react";

export interface Lado {
  titulo: string;
  cifra: string;
  nota: ReactNode;
}

/** Dos lados y la diferencia en el centro, como el marcador del pabellón. */
export function Marcador({ izquierda, centro, derecha, nombre }: { izquierda: Lado; centro: Lado; derecha: Lado; nombre: string }) {
  return (
    <section className="marcador" aria-label={nombre}>
      {[izquierda, centro, derecha].map((l) => (
        <div key={l.titulo} className={l === centro ? "marcador-centro" : "marcador-lado"}>
          <h2>{l.titulo}</h2>
          <p className="marcador-cifra" data-larga={l.cifra.length > 8 || undefined}>{l.cifra}</p>
          <p>{l.nota}</p>
        </div>
      ))}
    </section>
  );
}
