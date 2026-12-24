"use client";

import { useState } from "react";

export interface Barra {
  mes: string;
  mesLargo: string;
  ingresos: number;
  etiqueta: string;
  clientes: number;
}

/** Tope del eje y separación entre líneas, en números redondos. */
function escala(maximo: number): { tope: number; paso: number } {
  const bruto = Math.max(maximo, 100_00) / 4;
  const potencia = 10 ** Math.floor(Math.log10(bruto));
  const paso = [1, 2, 2.5, 5, 10].map((n) => n * potencia).find((n) => n >= bruto) ?? bruto;
  return { tope: Math.ceil(Math.max(maximo, 1) / paso) * paso, paso };
}

const eje = new Intl.NumberFormat("es-ES", { useGrouping: "always" });

export function GraficoIngresos({ barras }: { barras: Barra[] }) {
  const [activa, setActiva] = useState<number | null>(null);
  const { tope, paso } = escala(Math.max(...barras.map((b) => b.ingresos)));
  const lineas = Array.from({ length: Math.round(tope / paso) + 1 }, (_, i) => i * paso);

  return (
    <div className="grafico">
      <div className="grafico-plano" onPointerLeave={() => setActiva(null)}>
        {lineas.map((valor) => (
          <div key={valor} className="grafico-linea" style={{ bottom: `${(valor / tope) * 100}%` }}>
            <span>{eje.format(valor / 100)}</span>
          </div>
        ))}
        <div className="grafico-barras">
          {barras.map((b, i) => (
            <button
              key={b.mesLargo}
              type="button"
              className="grafico-hueco"
              aria-label={`${b.mesLargo}: ${b.etiqueta}, ${b.clientes} clientes`}
              onPointerEnter={() => setActiva(i)}
              onFocus={() => setActiva(i)}
              onBlur={() => setActiva(null)}
              onClick={() => setActiva(i)}
              onKeyDown={(e) => e.key === "Escape" && setActiva(null)}
            >
              <span className="grafico-barra" style={{ height: `${(b.ingresos / tope) * 100}%` }}>
                {activa === i ? (
                  <span
                    className="grafico-detalle"
                    data-lado={i < 2 ? "inicio" : i > barras.length - 3 ? "fin" : undefined}
                  >
                    <strong>{b.etiqueta}</strong>
                    <span>{b.mesLargo}</span>
                    <span>{b.clientes === 1 ? "1 cliente" : `${b.clientes} clientes`}</span>
                  </span>
                ) : (
                  i === barras.length - 1 && <span className="grafico-valor">{b.etiqueta}</span>
                )}
              </span>
            </button>
          ))}
        </div>
      </div>
      <div className="grafico-meses" aria-hidden="true">
        {barras.map((b) => (
          <span key={b.mesLargo}>{b.mes}</span>
        ))}
      </div>
    </div>
  );
}
