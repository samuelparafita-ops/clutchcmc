"use client";

import { X } from "lucide-react";
import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useId, useRef, type ReactNode } from "react";

const Cerrar = createContext<(() => void) | null>(null);
export const useCerrar = () => useContext(Cerrar);

/** Panel lateral. Lo abre la dirección de la página, así que "atrás" también lo cierra. */
export function Panel({ titulo, volver, children }: { titulo: string; volver: string; children: ReactNode }) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const idTitulo = useId();
  const cerrar = useCallback(() => router.push(volver, { scroll: false }), [router, volver]);

  useEffect(() => {
    const d = dialogo.current;
    if (d && !d.open) {
      d.showModal();
      // Con ratón, directo al primer campo. En el móvil no, para que no salte el teclado.
      const destino = matchMedia("(pointer: fine)").matches ? "form :is(input:not([type=hidden]), select, textarea)" : "h2";
      d.querySelector<HTMLElement>(destino)?.focus();
    }
    return () => d?.close();
  }, []);

  return (
    <dialog
      ref={dialogo}
      className="panel"
      aria-labelledby={idTitulo}
      onCancel={(e) => {
        e.preventDefault();
        cerrar();
      }}
    >
      <header>
        <h2 id={idTitulo} tabIndex={-1}>{titulo}</h2>
        <button type="button" className="boton-icono" onClick={cerrar} aria-label="Cerrar">
          <X size={20} aria-hidden="true" />
        </button>
      </header>
      <Cerrar value={cerrar}>{children}</Cerrar>
    </dialog>
  );
}
