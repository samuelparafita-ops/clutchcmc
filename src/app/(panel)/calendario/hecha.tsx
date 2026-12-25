"use client";

import { useOptimistic, useTransition } from "react";
import { marcarTarea } from "@/acciones/guardar";

export function Hecha({ id, titulo, hecha = false, conTexto }: { id: string; titulo: string; hecha?: boolean; conTexto?: boolean }) {
  const [marcada, setMarcada] = useOptimistic(hecha);
  const [, empezar] = useTransition();
  return (
    <label className="casilla">
      <input
        type="checkbox"
        checked={marcada}
        aria-label={conTexto ? undefined : `Hecha: ${titulo}`}
        onChange={(e) => {
          const valor = e.target.checked;
          empezar(async () => {
            setMarcada(valor);
            await marcarTarea(id, valor);
          });
        }}
      />
      {conTexto && "Hecha"}
    </label>
  );
}
