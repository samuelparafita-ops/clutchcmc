import type { Metadata } from "next";
import Link from "next/link";
import { FormCliente } from "@/componentes/form-cliente";
import { Panel } from "@/componentes/panel";
import { ruta } from "@/componentes/ruta";
import { PERFILES } from "@/config/nombres";
import { NOMBRE_PERIODICIDAD, NOMBRE_PLAN } from "@/config/tarifas";
import * as datos from "@/datos/consultas";
import { diasEntre, hoyEnMadrid } from "@/negocio/fechas";
import { cuenta, diaMes, euros, eurosExactos, fechaCorta, numero } from "@/negocio/formato";
import {
  alta, clientesActivos, facturadoA, ingresosRecurrentes, ltvEstimado, periodoActual, planSiguiente, suscripcionActiva,
} from "@/negocio/metricas";
import type { Cliente, Fecha } from "@/negocio/tipos";

export const metadata: Metadata = { title: "Clientes" };

const ESTADOS = {
  activo: { nombre: "Al día", tono: "bien" },
  futuro: { nombre: "Aún no empieza", tono: "neutro" },
  cobro: { nombre: "Cobro fallido", tono: "alerta" },
  baja: { nombre: "Baja", tono: "neutro" },
} as const;

const VISTAS = [
  { ver: "activos", nombre: "Activos", incluye: ["activo", "cobro", "futuro"] },
  { ver: "cobro", nombre: "Cobro fallido", incluye: ["cobro"] },
  { ver: "bajas", nombre: "Bajas", incluye: ["baja"] },
] as const;

function fila(cliente: Cliente, hoy: Fecha) {
  const activa = suscripcionActiva(cliente, hoy);
  const suscripcion = activa ?? cliente.suscripciones.at(-1);
  const estado: keyof typeof ESTADOS = activa
    ? cliente.cobro_fallido ? "cobro" : "activo"
    : suscripcion && suscripcion.inicio > hoy ? "futuro" : "baja";
  return { cliente, suscripcion, estado };
}

function cuando(dias: number): string {
  return dias === 0 ? "hoy" : dias === 1 ? "mañana" : `en ${numero(dias)} días`;
}

export default async function Clientes({ searchParams }: PageProps<"/clientes">) {
  const q = await searchParams;
  const vista = VISTAS.find((v) => v.ver === q.ver) ?? VISTAS[0];
  const ver = vista === VISTAS[0] ? undefined : vista.ver;
  const hoy = hoyEnMadrid();
  const clientes = await datos.clientes();
  const filas = clientes.map((c) => fila(c, hoy));
  const enVista = (v: (typeof VISTAS)[number]) => filas.filter((f) => (v.incluye as readonly string[]).includes(f.estado));
  const visibles = enVista(vista);

  const activos = clientesActivos(clientes, hoy);
  const recurrente = ingresosRecurrentes(clientes, hoy);
  const estimado = ltvEstimado(clientes, hoy);
  const enServicio = clientes.filter((c) => suscripcionActiva(c, hoy));
  const atletas = enServicio.reduce((t, c) => t + (c.atletas ?? 0), 0);
  const profesionales = enServicio.reduce((t, c) => t + (c.profesionales ?? 0), 0);

  return (
    <>
      <div className="titulo">
        <h1>Clientes</h1>
        <Link href={ruta("/clientes", { ver, nuevo: "cliente" })} scroll={false} className="boton">Añadir cliente</Link>
      </div>

      <dl className="cifras">
        <div><dt>Clientes activos</dt><dd className="num">{numero(activos)}</dd><dd>{cuenta(profesionales, "profesional", "profesionales")}, {cuenta(atletas, "atleta", "atletas")}</dd></div>
        <div><dt>Ingreso recurrente al mes</dt><dd className="num">{euros(recurrente)}</dd><dd>{activos ? `${eurosExactos(recurrente / activos)} por cliente` : "Sin clientes activos"}</dd></div>
        <div>
          <dt>LTV estimado</dt>
          <dd className="num">{estimado ? euros(estimado.valor) : "–"}</dd>
          <dd>{estimado ? `Un cliente dura unos ${numero(estimado.meses)} meses, con ${cuenta(estimado.bajas, "baja", "bajas")} hasta hoy` : "Se calcula a partir de la primera baja"}</dd>
        </div>
      </dl>

      <section className="bloque" aria-label={vista.nombre}>
        <div className="filtros" role="group" aria-label="Filtrar clientes">
          {VISTAS.map((v) => (
            <Link key={v.ver} href={ruta("/clientes", { ver: v === VISTAS[0] ? undefined : v.ver })} aria-current={v === vista ? "true" : undefined}>
              {v.nombre} <span>{enVista(v).length}</span>
            </Link>
          ))}
        </div>
        {visibles.length === 0 ? (
          <p className="vacio">
            {vista.ver === "activos"
              ? "Añade tu primer cliente con su plan y su fecha de alta. La facturación y el LTV se calculan solos."
              : vista.ver === "cobro" ? "Ningún cobro fallido." : "Ninguna baja."}
          </p>
        ) : (
          <table className="apilable">
            <thead>
              <tr>
                <th scope="col">Cliente</th>
                <th scope="col">Estado</th>
                <th scope="col">Plan</th>
                <th scope="col">Periodo pagado</th>
                <th scope="col">Alta</th>
                <th scope="col">Tamaño</th>
                <th scope="col" className="num">LTV</th>
              </tr>
            </thead>
            <tbody>
              {visibles.map(({ cliente: c, suscripcion: s, estado }) => {
                const periodo = s && periodoActual(s, hoy);
                const inicio = alta(c);
                return (
                  <tr key={c.id}>
                    <th scope="row">
                      <Link href={`/clientes/${c.id}`} className="enlace-fila">{c.nombre}</Link>
                      <small>{PERFILES[c.perfil]}{c.ciudad && `, ${c.ciudad}`}</small>
                    </th>
                    <td data-campo="Estado"><span className="estado" data-tono={ESTADOS[estado].tono}>{ESTADOS[estado].nombre}</span></td>
                    <td data-campo="Plan">{s ? <span>{NOMBRE_PLAN[s.plan]}<small>{NOMBRE_PERIODICIDAD[s.periodicidad]}, {eurosExactos(s.importe)}</small></span> : "Sin plan"}</td>
                    <td data-campo="Periodo pagado">
                      {!s || !periodo ? "–" : estado === "baja" ? (
                        <span>Terminó el {fechaCorta(s.fin!)}</span>
                      ) : estado === "futuro" ? (
                        <span>Empieza el {fechaCorta(s.inicio)}</span>
                      ) : (
                        <span>
                          {periodo.desde.slice(0, 4) === periodo.hasta.slice(0, 4) ? diaMes(periodo.desde) : fechaCorta(periodo.desde)} a {fechaCorta(periodo.hasta)}
                          <small>{s.fin && s.fin <= periodo.hasta ? `${planSiguiente(c, s) ? "Cambia de plan" : "Baja"} ${cuando(diasEntre(hoy, s.fin))}` : `Se renueva ${cuando(diasEntre(hoy, periodo.hasta))}`}</small>
                        </span>
                      )}
                    </td>
                    <td data-campo="Alta" className="fecha">{inicio ? fechaCorta(inicio) : "–"}</td>
                    <td data-campo="Tamaño">
                      {c.profesionales === null && c.atletas === null ? "Sin apuntar" : (
                        <span>
                          {c.atletas === null ? "–" : cuenta(c.atletas, "atleta", "atletas")}
                          <small>{c.profesionales === null ? "" : cuenta(c.profesionales, "profesional", "profesionales")}</small>
                        </span>
                      )}
                    </td>
                    <td data-campo="LTV" className="num">{eurosExactos(facturadoA(c, hoy))}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
        <p className="nota">LTV: lo facturado a cada cliente hasta hoy, sin IVA. El tamaño es el número de atletas y de profesionales que usan Clutch con ese cliente.</p>
      </section>

      {q.nuevo === "cliente" && (
        <Panel titulo="Añadir cliente" volver={ruta("/clientes", { ver })}><FormCliente hoy={hoy} /></Panel>
      )}
    </>
  );
}
