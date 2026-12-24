"use client";

import Link from "next/link";
import { useState } from "react";
import { euros, mayuscula, mesCorto, mesLargo, numero } from "@/negocio/formato";
import type { Mes } from "@/negocio/cuentas";

/** Tope del eje y separación entre líneas, en números redondos. */
function escala(maximo: number): { tope: number; paso: number } {
  const bruto = Math.max(maximo, 100_00) / 4;
  const potencia = 10 ** Math.floor(Math.log10(bruto));
  const paso = [1, 2, 2.5, 5, 10].map((n) => n * potencia).find((n) => n >= bruto) ?? bruto;
  return { tope: Math.ceil(Math.max(maximo, 100_00) / paso) * paso, paso };
}

export function GraficoCuentas({ meses, elegidos }: { meses: Mes[]; elegidos: string[] }) {
  const [activo, setActivo] = useState<number | null>(null);
  const { tope, paso } = escala(Math.max(...meses.flatMap((m) => [m.facturado, m.gastado])));
  const lineas = Array.from({ length: Math.round(tope / paso) + 1 }, (_, i) => i * paso);

  return (
    <>
      <ul className="leyenda">
        <li data-serie="elegido">Facturado en el periodo elegido</li>
        <li data-serie="facturado">Facturado</li>
        <li data-serie="gastado">Gastado</li>
      </ul>
      <div className="grafico">
        <div className="grafico-plano" onPointerLeave={() => setActivo(null)}>
          {lineas.map((v) => (
            <div key={v} className="grafico-linea" style={{ bottom: `${(v / tope) * 100}%` }}>
              <span>{numero(v / 100)}</span>
            </div>
          ))}
          <div className="grafico-barras">
            {meses.map((m, i) => (
              <Link
                key={m.mes}
                href={`/facturacion?p=${m.mes.slice(0, 7)}`}
                scroll={false}
                prefetch={false}
                className="grafico-hueco"
                data-elegido={elegidos.includes(m.mes) || undefined}
                aria-label={`${mesLargo(m.mes)}: facturado ${euros(m.facturado)}, gastado ${euros(m.gastado)}`}
                onPointerEnter={() => setActivo(i)}
                onFocus={() => setActivo(i)}
                onBlur={() => setActivo(null)}
              >
                <span className="grafico-barra" data-serie="facturado" style={{ height: `${(m.facturado / tope) * 100}%` }} />
                <span className="grafico-barra" data-serie="gastado" style={{ height: `${(m.gastado / tope) * 100}%` }} />
                {activo === i && (
                  <span className="grafico-detalle" data-lado={i < 3 ? "inicio" : i > 8 ? "fin" : undefined}>
                    <span>{mayuscula(mesLargo(m.mes))}</span>
                    <span>Facturado <strong>{euros(m.facturado)}</strong></span>
                    <span>Gastado <strong>{euros(m.gastado)}</strong></span>
                    <span>Beneficio <strong>{euros(m.facturado - m.gastado)}</strong></span>
                  </span>
                )}
              </Link>
            ))}
          </div>
        </div>
        <div className="grafico-meses" aria-hidden="true">
          {meses.map((m) => <span key={m.mes}>{mesCorto(m.mes).slice(0, 3)}</span>)}
        </div>
      </div>
    </>
  );
}
