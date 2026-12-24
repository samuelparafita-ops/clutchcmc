import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { inicioDeMes, rejilla, sumarMeses } from "@/negocio/fechas";
import { esFecha } from "@/negocio/formularios";
import { diaLargo, mayuscula, mesLargo } from "@/negocio/formato";
import type { Fecha } from "@/negocio/tipos";

export function leerMes(texto: string | undefined, hoy: Fecha): Fecha {
  return texto && esFecha(`${texto}-01`) ? `${texto}-01` : inicioDeMes(hoy);
}

export function Pasos({ nombre, anterior, siguiente, volver }: {
  nombre: string; anterior: string; siguiente: string; volver?: { texto: string; href: string };
}) {
  return (
    <div className="pasos">
      <Link href={anterior} className="boton-icono" aria-label="Anterior" scroll={false}><ChevronLeft size={20} aria-hidden="true" /></Link>
      <strong aria-live="polite">{nombre}</strong>
      <Link href={siguiente} className="boton-icono" aria-label="Siguiente" scroll={false}><ChevronRight size={20} aria-hidden="true" /></Link>
      {volver && <Link href={volver.href} className="enlace" scroll={false}>{volver.texto}</Link>}
    </div>
  );
}

export function PasosMes({ mes, hoy, href }: { mes: Fecha; hoy: Fecha; href: (mes: string | undefined) => string }) {
  return (
    <Pasos
      nombre={mayuscula(mesLargo(mes))}
      anterior={href(sumarMeses(mes, -1).slice(0, 7))}
      siguiente={href(sumarMeses(mes, 1).slice(0, 7))}
      volver={mes === inicioDeMes(hoy) ? undefined : { texto: "Ir a hoy", href: href(undefined) }}
    />
  );
}

const SEMANA = ["lun", "mar", "mié", "jue", "vie", "sáb", "dom"];

/** En pantalla ancha, rejilla de semanas. En el móvil, lista de los días que tienen algo. */
export function RejillaMes({ mes, hoy, dias, anadir, vacio }: {
  mes: Fecha;
  hoy: Fecha;
  dias: Map<Fecha, ReactNode>;
  anadir: { texto: string; href: (dia: Fecha) => string };
  vacio: string;
}) {
  const delMes = (d: Fecha) => d.slice(0, 7) === mes.slice(0, 7);
  const fechas = rejilla(mes);
  return (
    <div className="mes">
      <div className="mes-semana" aria-hidden="true">{SEMANA.map((d) => <span key={d}>{d}</span>)}</div>
      <ol>
        {fechas.map((d) => (
          <li key={d} data-fuera={!delMes(d) || undefined} data-hoy={d === hoy || undefined} data-vacio={!dias.has(d) || undefined}>
            <div className="mes-dia">
              <time dateTime={d} aria-label={diaLargo(d)}>{Number(d.slice(8))}</time>
              <span className="mes-dia-largo" aria-hidden="true">{mayuscula(diaLargo(d))}</span>
              <Link href={anadir.href(d)} scroll={false} prefetch={false} className="mes-anadir" aria-label={`${anadir.texto}, ${diaLargo(d)}`}>
                <Plus size={16} aria-hidden="true" />
              </Link>
            </div>
            {dias.get(d)}
          </li>
        ))}
      </ol>
      {!fechas.some((d) => delMes(d) && dias.has(d)) && <p className="nota mes-vacio">{vacio}</p>}
    </div>
  );
}
