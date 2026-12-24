"use client";

import { useRef } from "react";
import { NOMBRE_PERIODICIDAD, NOMBRE_PLAN, TARIFAS } from "@/config/tarifas";
import { leerEuros } from "@/negocio/formularios";
import { paraCampo } from "@/negocio/formato";
import type { Fecha, Periodicidad, Plan, Suscripcion } from "@/negocio/tipos";
import { Entrada, Opciones } from "./formulario";

/** Plan, pago e importe. Al cambiar de plan propone su tarifa, salvo que el importe se haya tocado a mano. */
export function CamposSuscripcion({ de, inicio, etiquetaInicio }: {
  de?: Pick<Suscripcion, "plan" | "periodicidad" | "importe">;
  inicio: Fecha;
  etiquetaInicio: string;
}) {
  const caja = useRef<HTMLDivElement>(null);
  const tarifas = Object.values(TARIFAS).flatMap((t) => Object.values(t));

  function proponer() {
    const raiz = caja.current!;
    const valor = (n: string) => raiz.querySelector<HTMLInputElement>(`[name=${n}]:checked`)?.value;
    const importe = raiz.querySelector<HTMLInputElement>("[name=importe]")!;
    const escrito = leerEuros(importe.value);
    if (importe.value && (escrito === null || !tarifas.includes(escrito))) return;
    importe.value = paraCampo(TARIFAS[valor("plan") as Plan][valor("periodicidad") as Periodicidad]);
  }

  return (
    <div ref={caja} className="grupo" onChange={(e) => (e.target as HTMLInputElement).type === "radio" && proponer()}>
      <Opciones nombre="plan" etiqueta="Plan" opciones={NOMBRE_PLAN} valor={de?.plan ?? "basico"} />
      <Opciones nombre="periodicidad" etiqueta="Pago" opciones={NOMBRE_PERIODICIDAD} valor={de?.periodicidad ?? "mensual"} />
      <Entrada
        nombre="importe"
        etiqueta="Importe de cada pago, sin IVA"
        ayuda="Sale de la tarifa. Cámbialo si habéis pactado otro precio."
        sufijo="€"
        inputMode="decimal"
        defaultValue={paraCampo(de?.importe ?? TARIFAS.basico.mensual)}
      />
      <Entrada nombre="inicio" etiqueta={etiquetaInicio} type="date" defaultValue={inicio} />
    </div>
  );
}
