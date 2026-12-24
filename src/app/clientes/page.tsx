import type { Metadata } from "next";
import Link from "next/link";
import { NOMBRE_PERIODICIDAD, NOMBRE_PLAN } from "@/config/tarifas";
import { origen } from "@/datos/origen";
import { eurosExactos, fechaCorta, NOMBRE_PERFIL } from "@/negocio/formato";
import { proximaRenovacion, suscripcionActiva } from "@/negocio/metricas";
import type { Cliente, Fecha } from "@/negocio/tipos";

export const metadata: Metadata = { title: "Clientes" };

function fila(cliente: Cliente, hoy: Fecha) {
  const activa = suscripcionActiva(cliente, hoy);
  const suscripcion = activa ?? cliente.suscripciones.at(-1);
  const estado = !activa ? "baja" : cliente.cobroFallido ? "cobro" : "activo";
  return { cliente, suscripcion, estado } as const;
}

const ESTADOS = {
  activo: { nombre: "Al día", tono: "bien" },
  cobro: { nombre: "Cobro fallido", tono: "alerta" },
  baja: { nombre: "Baja", tono: "neutro" },
} as const;

const VISTAS = [
  { ver: "activos", nombre: "Activos", incluye: ["activo", "cobro"] },
  { ver: "cobro", nombre: "Cobro fallido", incluye: ["cobro"] },
  { ver: "bajas", nombre: "Bajas", incluye: ["baja"] },
] as const;

export default async function Clientes({ searchParams }: PageProps<"/clientes">) {
  const { ver } = await searchParams;
  const vista = VISTAS.find((v) => v.ver === ver) ?? VISTAS[0];
  const hoy = origen.hoy();
  const filas = (await origen.clientes()).map((c) => fila(c, hoy));
  const enVista = (v: (typeof VISTAS)[number]) =>
    filas.filter((f) => (v.incluye as readonly string[]).includes(f.estado));
  const visibles = enVista(vista);

  return (
    <>
      <div className="titulo">
        <h1>Clientes</h1>
        <div className="filtros" role="group" aria-label="Filtrar clientes">
          {VISTAS.map((v) => (
            <Link
              key={v.ver}
              href={v.ver === "activos" ? "/clientes" : `/clientes?ver=${v.ver}`}
              aria-current={v === vista ? "true" : undefined}
            >
              {v.nombre} <span>{enVista(v).length}</span>
            </Link>
          ))}
        </div>
      </div>

      <section className="bloque" aria-label={vista.nombre}>
        {visibles.length === 0 ? (
          <p className="nota">No hay clientes en esta vista.</p>
        ) : (
          <table className="apilable">
            <thead>
              <tr>
                <th scope="col">Cliente</th>
                <th scope="col">Estado</th>
                <th scope="col">Plan</th>
                <th scope="col" className="num">Importe sin IVA</th>
                <th scope="col" className="num">Alta</th>
                <th scope="col" className="num">{vista.ver === "bajas" ? "Baja" : "Próximo cobro"}</th>
              </tr>
            </thead>
            <tbody>
              {visibles.map(({ cliente, suscripcion: s, estado }) => (
                <tr key={cliente.id}>
                  <th scope="row">
                    {cliente.nombre}
                    <small>{NOMBRE_PERFIL[cliente.perfil]}</small>
                  </th>
                  <td data-campo="Estado">
                    <span className="estado" data-tono={ESTADOS[estado].tono}>{ESTADOS[estado].nombre}</span>
                  </td>
                  <td data-campo="Plan">
                    {s ? `${NOMBRE_PLAN[s.plan]} ${NOMBRE_PERIODICIDAD[s.periodicidad].toLowerCase()}` : "Sin plan"}
                  </td>
                  <td data-campo="Importe sin IVA" className="num">{s ? eurosExactos(s.importe) : "–"}</td>
                  <td data-campo="Alta" className="num">
                    {cliente.suscripciones[0] ? fechaCorta(cliente.suscripciones[0].inicio) : "–"}
                  </td>
                  <td data-campo={vista.ver === "bajas" ? "Baja" : "Próximo cobro"} className="num">
                    {!s ? "–" : s.fin ? fechaCorta(s.fin) : fechaCorta(proximaRenovacion(s, hoy))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </>
  );
}
