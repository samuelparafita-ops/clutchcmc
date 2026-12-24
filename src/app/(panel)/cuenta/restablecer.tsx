"use client";

import { useState, useTransition } from "react";
import { restablecerSocio } from "@/acceso/acciones";

export function Restablecer({ socio }: { socio: string }) {
  const [paso, setPaso] = useState<"inicio" | "seguro" | "hecho">("inicio");
  const [ocupado, empezar] = useTransition();
  if (paso === "hecho") return <p role="status">Hecho. {socio} ya puede elegir otra contraseña desde «Es mi primera vez».</p>;
  if (paso === "inicio") {
    return <button type="button" className="boton-segundo" onClick={() => setPaso("seguro")}>Restablecer el acceso de {socio}</button>;
  }
  return (
    <div className="confirmar" role="group" aria-label="Confirmar">
      <button
        type="button"
        className="boton-peligro"
        autoFocus
        aria-disabled={ocupado || undefined}
        onClick={() => !ocupado && empezar(async () => { await restablecerSocio(); setPaso("hecho"); })}
      >
        {ocupado ? "Restableciendo…" : "Sí, restablecer"}
      </button>
      <button type="button" className="boton-texto" onClick={() => setPaso("inicio")}>No</button>
    </div>
  );
}
