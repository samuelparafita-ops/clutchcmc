import type { Metadata } from "next";
import Link from "next/link";
import { guardarIngreso } from "@/acciones/guardar";
import { FormGasto } from "@/componentes/form-gasto";
import { Entrada, Formulario } from "@/componentes/formulario";
import { GraficoCuentas } from "@/componentes/grafico-cuentas";
import { Marcador } from "@/componentes/marcador";
import { Pasos } from "@/componentes/mes";
import { Panel } from "@/componentes/panel";
import { ruta, uno } from "@/componentes/ruta";
import { CATEGORIAS, PAGADORES } from "@/config/nombres";
import * as datos from "@/datos/consultas";
import { apuntes, cuentas, porMeses, sinIva } from "@/negocio/cuentas";
import { hoyEnMadrid } from "@/negocio/fechas";
import { cuenta, diaMes, euros, eurosExactos, fechaCorta, mesLargo, paraCampo, porcentaje, veces } from "@/negocio/formato";
import { clientesActivos, ingresosRecurrentes } from "@/negocio/metricas";
import { comparable, dentro, desplazar, hastaHoy, leerPeriodo, periodoDe, type TipoPeriodo } from "@/negocio/periodos";
import type { Categoria } from "@/negocio/tipos";

export const metadata: Metadata = { title: "Facturación" };

const TIPOS: Record<TipoPeriodo, string> = { mes: "Mes", trimestre: "Trimestre", ano: "Año" };

export default async function Facturacion({ searchParams }: PageProps<"/facturacion">) {
  const q = await searchParams;
  const hoy = hoyEnMadrid();
  const periodo = leerPeriodo(q.p, hoy);
  const enCurso = periodoDe(periodo.tipo, hoy);
  const p = uno(q.p);
  const aqui = ruta("/facturacion", { p });
  const abrir = (extra: Record<string, string>) => ruta("/facturacion", { p, ...extra });

  const [clientes, ingresos, gastos] = await Promise.all([datos.clientes(), datos.ingresos(), datos.gastos()]);
  const pagos = apuntes(gastos, hoy);
  const tramo = hastaHoy(periodo, hoy);
  const previo = comparable(periodo, hoy);
  const c = cuentas(clientes, ingresos, pagos, tramo);
  const antes = cuentas(clientes, ingresos, pagos, previo);
  const referencia = previo.aMedias ? `a ${diaMes(previo.fin)}` : `en ${desplazar(periodo, -1).nombre.toLowerCase()}`;

  const nota = (importe: number) => (periodo.inicio > hoy ? "Este periodo aún no ha empezado" : `${euros(importe)} ${referencia}`);

  const meses = porMeses(clientes, ingresos, pagos, tramo.fin < tramo.inicio ? hoy : tramo.fin, hoy);
  const elegidos = meses.map((m) => m.mes).filter((m) => m >= periodo.inicio && m <= periodo.fin);
  const recurrente = ingresosRecurrentes(clientes, hoy);
  const activos = clientesActivos(clientes, hoy);

  const categorias = (Object.keys(CATEGORIAS) as Categoria[])
    .map((id) => ({ id, importe: c.porCategoria[id] }))
    .sort((a, b) => b.importe - a.importe);
  const mayor = categorias[0]!.importe;
  const pagosPeriodo = pagos.filter((a) => dentro(a.fecha, tramo));
  const otros = ingresos.filter((i) => dentro(i.fecha, tramo));

  const gasto = gastos.find((g) => g.id === q.gasto);
  const ingreso = ingresos.find((i) => i.id === q.ingreso);

  return (
    <>
      <div className="titulo">
        <h1>Facturación</h1>
        <div className="acciones">
          <Link href={abrir({ nuevo: "ingreso" })} scroll={false} className="boton-segundo">Añadir ingreso</Link>
          <Link href={abrir({ nuevo: "gasto" })} scroll={false} className="boton">Añadir gasto</Link>
        </div>
      </div>

      <div className="barra">
        <Pasos
          nombre={periodo.nombre}
          anterior={ruta("/facturacion", { p: desplazar(periodo, -1).clave })}
          siguiente={ruta("/facturacion", { p: desplazar(periodo, 1).clave })}
          volver={periodo.clave === enCurso.clave ? undefined : { texto: "Ir a hoy", href: ruta("/facturacion", { p: enCurso.clave }) }}
        />
        <div className="filtros" role="group" aria-label="Periodo">
          {(Object.keys(TIPOS) as TipoPeriodo[]).map((t) => (
            <Link
              key={t}
              href={ruta("/facturacion", { p: periodoDe(t, tramo.fin < tramo.inicio ? periodo.inicio : tramo.fin).clave })}
              scroll={false}
              aria-current={t === periodo.tipo ? "true" : undefined}
            >
              {TIPOS[t]}
            </Link>
          ))}
        </div>
      </div>

      <Marcador
        nombre="Resultado del periodo"
        izquierda={{ titulo: "Facturado", cifra: euros(c.facturado), nota: nota(antes.facturado) }}
        centro={{
          titulo: c.beneficio < 0 ? "Pérdida" : "Beneficio",
          cifra: euros(c.beneficio),
          nota: c.margen === null ? "Sin facturación en el periodo" : `${porcentaje(c.margen)} de lo facturado`,
        }}
        derecha={{ titulo: "Gastado", cifra: euros(c.gastado), nota: nota(antes.gastado) }}
      />

      <div className="columnas parejas">
        <section className="bloque" aria-labelledby="evolucion">
          <h2 id="evolucion">Facturado y gastado, mes a mes</h2>
          <p className="nota">Euros sin IVA. Un pago anual o semestral cuenta entero el mes en que se cobra.</p>
          <GraficoCuentas meses={meses} elegidos={elegidos} />
          <details>
            <summary>Ver como tabla</summary>
            <table>
              <thead><tr><th scope="col">Mes</th><th scope="col" className="num">Facturado</th><th scope="col" className="num">Gastado</th><th scope="col" className="num">Beneficio</th></tr></thead>
              <tbody>
                {meses.toReversed().map((m) => (
                  <tr key={m.mes}>
                    <th scope="row">{mesLargo(m.mes)}</th>
                    <td className="num">{euros(m.facturado)}</td>
                    <td className="num">{euros(m.gastado)}</td>
                    <td className="num">{euros(m.facturado - m.gastado)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </details>
        </section>

        <section className="bloque" aria-labelledby="ratios">
          <h2 id="ratios">Ratios</h2>
          <dl className="ratios">
            <div>
              <dt>ROAS</dt>
              <dd className="num">{c.roas === null ? "–" : veces(c.roas)}</dd>
              <dd>{c.roas === null ? "No hay gasto en publicidad en el periodo." : "Facturado a clientes que llegaron por un anuncio, por cada euro en publicidad."}</dd>
            </div>
            <div>
              <dt>Facturación / gasto</dt>
              <dd className="num">{c.porEuroGastado === null ? "–" : veces(c.porEuroGastado)}</dd>
              <dd>{c.porEuroGastado === null ? "No hay gastos en el periodo." : "Euros facturados por cada euro gastado, en total."}</dd>
            </div>
            <div>
              <dt>Ingreso recurrente al mes</dt>
              <dd className="num">{euros(recurrente)}</dd>
              <dd>Hoy, con {cuenta(activos, "cliente activo", "clientes activos")}. Los pagos largos se reparten entre sus meses.</dd>
            </div>
          </dl>
        </section>
      </div>

      <section className="bloque" aria-labelledby="gastos">
        <h2 id="gastos">En qué se va el dinero</h2>
        {c.gastado === 0 ? (
          <p className="nota">Todavía no hay gastos en este periodo.</p>
        ) : (
          <table className="apilable reparto">
            <thead>
              <tr>
                <th scope="col">Categoría</th>
                <th scope="col" className="reparto-barra"><span className="oculto">Proporción</span></th>
                <th scope="col" className="num">Importe</th>
                <th scope="col" className="num">Del gasto</th>
                <th scope="col" className="num">De lo facturado</th>
              </tr>
            </thead>
            <tbody>
              {categorias.map(({ id, importe }) => (
                <tr key={id} data-vacia={importe === 0 || undefined}>
                  <th scope="row">{CATEGORIAS[id]}</th>
                  <td className="reparto-barra" aria-hidden="true"><span style={{ width: `${(importe / mayor) * 100}%` }} /></td>
                  <td data-campo="Importe" className="num">{eurosExactos(importe)}</td>
                  <td data-campo="Del gasto" className="num">{porcentaje(importe / c.gastado)}</td>
                  <td data-campo="De lo facturado" className="num">{c.facturado > 0 ? porcentaje(importe / c.facturado) : "–"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <div className="columnas">
        <section className="bloque" aria-labelledby="pagos">
          <h2 id="pagos">Gastos del periodo</h2>
          <p className="nota">Importes sin IVA.</p>
          {pagosPeriodo.length === 0 ? (
            <p className="vacio">Apunta aquí servidores, proveedores, subcontratas o publicidad, y los ratios se calculan solos.</p>
          ) : (
            <ul className="lista">
              {pagosPeriodo.map(({ gasto: g, fecha }) => (
                <li key={`${g.id}-${fecha}`}>
                  <Link href={abrir({ gasto: g.id })} scroll={false} prefetch={false}>
                    <span><strong>{g.concepto}</strong><small>{fechaCorta(fecha)}, {CATEGORIAS[g.categoria].toLowerCase()}{g.repite === "mensual" ? ", cada mes" : g.repite === "anual" ? ", cada año" : ""}{g.pagado_por === "empresa" ? "" : `, lo pagó ${PAGADORES[g.pagado_por]}`}</small></span>
                    <span className="num">{eurosExactos(sinIva(g))}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="bloque" aria-labelledby="ingresos">
          <h2 id="ingresos">De dónde viene lo facturado</h2>
          <ul className="lista">
            <li><Link href="/clientes"><span><strong>Suscripciones</strong><small>Se calcula desde Clientes</small></span><span className="num">{eurosExactos(c.suscripciones)}</span></Link></li>
            {otros.map((i) => (
              <li key={i.id}>
                <Link href={abrir({ ingreso: i.id })} scroll={false} prefetch={false}>
                  <span><strong>{i.concepto}</strong><small>{fechaCorta(i.fecha)}</small></span>
                  <span className="num">{eurosExactos(i.importe)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {(q.nuevo === "gasto" || gasto) && (
        <Panel key={gasto?.id ?? "gasto"} titulo={gasto ? "Editar gasto" : "Añadir gasto"} volver={aqui}>
          <FormGasto gasto={gasto} hoy={hoy} paga="empresa" />
        </Panel>
      )}
      {(q.nuevo === "ingreso" || ingreso) && (
        <Panel key={ingreso?.id ?? "ingreso"} titulo={ingreso ? "Editar ingreso" : "Añadir ingreso"} volver={aqui}>
          <Formulario accion={guardarIngreso} boton={ingreso ? "Guardar cambios" : "Añadir ingreso"} borra={ingreso && { tabla: "ingresos", id: ingreso.id }}>
            <p className="nota">Para lo que no sea una suscripción: esas ya se cuentan desde Clientes.</p>
            <input type="hidden" name="id" value={ingreso?.id ?? ""} />
            <Entrada nombre="concepto" etiqueta="Concepto" defaultValue={ingreso?.concepto} placeholder="Formación a un club" />
            <Entrada nombre="importe" etiqueta="Importe sin IVA" sufijo="€" inputMode="decimal" defaultValue={ingreso && paraCampo(ingreso.importe)} />
            <Entrada nombre="fecha" etiqueta="Fecha de la factura" type="date" defaultValue={ingreso?.fecha ?? hoy} />
          </Formulario>
        </Panel>
      )}
    </>
  );
}
