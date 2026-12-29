import Link from "next/link";
import { CATEGORIAS, PAGADORES, REPETICIONES } from "@/config/nombres";
import { NOMBRE_PERIODICIDAD, NOMBRE_PLAN } from "@/config/tarifas";
import type { Movimiento } from "@/negocio/cuentas";
import { conSigno, diaMes, eurosExactos } from "@/negocio/formato";

interface Linea { concepto: string; tipo: string; detalle: string; href: string }

function describir({ origen }: Movimiento, abrir: (extra: Record<string, string>) => string): Linea {
  if ("cliente" in origen) {
    const { cliente, suscripcion: s } = origen;
    return { concepto: cliente.nombre, tipo: "Suscripción", detalle: `${NOMBRE_PLAN[s.plan]}, ${NOMBRE_PERIODICIDAD[s.periodicidad].toLowerCase()}`, href: `/clientes/${cliente.id}` };
  }
  if ("ingreso" in origen) return { concepto: origen.ingreso.concepto, tipo: "Otro ingreso", detalle: "", href: abrir({ ingreso: origen.ingreso.id }) };
  const g = origen.gasto;
  const detalle = [g.proveedor, g.repite === "no" ? "" : REPETICIONES[g.repite].toLowerCase(), g.pagado_por === "empresa" ? "" : `lo pagó ${PAGADORES[g.pagado_por]}`];
  return { concepto: g.concepto, tipo: CATEGORIAS[g.categoria], detalle: detalle.filter(Boolean).join(", "), href: abrir({ gasto: g.id }) };
}

/** Entradas y salidas en una sola tabla. Cada línea abre su cliente, su ingreso o su gasto. */
export function Libro({ lista, abrir, breve }: {
  lista: Movimiento[];
  abrir: (extra: Record<string, string>) => string;
  /** Solo fecha, concepto e importe, para columnas estrechas. */
  breve?: boolean;
}) {
  return (
    <table className="compacta">
      <thead>
        <tr><th scope="col">Fecha</th><th scope="col">Concepto</th>{!breve && <th scope="col" className="solo-ancho">Tipo</th>}<th scope="col" className="num">Importe</th></tr>
      </thead>
      <tbody>
        {lista.map((m) => {
          const l = describir(m, abrir);
          return (
            <tr key={m.clave}>
              <td className="fecha num-izquierda">{diaMes(m.fecha)}</td>
              <th scope="row">
                <Link href={l.href} scroll={false} prefetch={false} className="enlace-fila">{l.concepto}</Link>
                {!breve && l.detalle && <small>{l.detalle}</small>}
              </th>
              {!breve && <td className="apagado solo-ancho">{l.tipo}</td>}
              <td className="num">{conSigno(m.importe, eurosExactos)}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
