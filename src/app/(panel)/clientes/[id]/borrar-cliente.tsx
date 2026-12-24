"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { borrar } from "@/acciones/guardar";

export function BorrarCliente({ id }: { id: string }) {
  const [seguro, setSeguro] = useState(false);
  const [ocupado, empezar] = useTransition();
  const router = useRouter();
  if (!seguro) return <button type="button" className="boton-texto" onClick={() => setSeguro(true)}>Eliminar cliente</button>;
  return (
    <div className="confirmar" role="group" aria-label="Confirmar">
      <p>Se borra también todo lo que facturó. Si solo se ha dado de baja, pon la fecha en su suscripción.</p>
      <button
        type="button"
        className="boton-peligro"
        autoFocus
        aria-disabled={ocupado || undefined}
        onClick={() => !ocupado && empezar(async () => {
          router.replace("/clientes");
          await borrar("clientes", id);
        })}
      >
        {ocupado ? "Eliminando…" : "Sí, eliminar"}
      </button>
      <button type="button" className="boton-texto" onClick={() => setSeguro(false)}>No</button>
    </div>
  );
}
