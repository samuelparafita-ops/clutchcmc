import type { Metadata } from "next";
import Link from "next/link";
import { guardarIngreso } from "@/acciones/guardar";
import { FormGasto } from "@/componentes/form-gasto";
import { Entrada, Formulario } from "@/componentes/formulario";
import { GraficoCuentas } from "@/componentes/grafico-cuentas";
import { Pasos } from "@/componentes/mes";
import { Panel } from "@/componentes/panel";
import { ruta, uno } from "@/componentes/ruta";
import { Tablero, Variacion, type Cifra } from "@/componentes/tablero";
import { CATEGORIAS } from "@/config/nombres";
import { NOMBRE_PLAN } from "@/config/tarifas";
import * as datos from "@/datos/consultas";
import { apuntes, captacion, cuentas, movimientos, porMeses } from "@/negocio/cuentas";
import { hoyEnMadrid, sumarDias } from "@/negocio/fechas";
import { conSigno, cuenta, euros, eurosExactos, fechaCorta, mayuscula, mesLargo, numero, paraCampo, porcentaje, puntos, veces } from "@/negocio/formato";
import { clientesActivos, ingresoMensual, ingresosRecurrentes, ltvEstimado, movimientoRecurrente, suscripcionActiva } from "@/negocio/metricas";
import { comparable, desplazar, hastaHoy, leerPeriodo, periodoDe, type TipoPeriodo } from "@/negocio/periodos";
import type { Categoria, Plan } from "@/negocio/tipos";
import { Libro } from "./libro";

export const metadata: Metadata = { title: "Facturación" };

const TIPOS: Record<TipoPeriodo, string> = { mes: "Mes", trimestre: "Trimestre", ano: "Año" };

const DIAS_PROXIMOS = 30;

interface Linea { nombre: string; importe: number; antes: number; mejor?: Cifra["mejor"]; gasto?: boolean; total?: boolean }

export default async function Facturacion({ searchParams }: PageProps<"/facturacion">) {
  const q = await searchParams;
  const hoy = hoyEnMadrid();
  const periodo = leerPeriodo(q.p, hoy);
  const enCurso = periodoDe(periodo.tipo, hoy);
  const p = uno(q.p);
  const verLibro = uno(q.libro);
  const aqui = ruta("/facturacion", { p, libro: verLibro });
  const abrir = (extra: Record<string, string>) => ruta("/facturacion", { p, libro: verLibro, ...extra });
  const ir = (clave: string) => ruta("/facturacion", { p: clave, libro: verLibro });

  const [clientes, ingresos, gastos] = await Promise.all([datos.clientes(), datos.ingresos(), datos.gastos()]);
  const pagos = apuntes(gastos, hoy);
  const tramo = hastaHoy(periodo, hoy);
  const previo = comparable(periodo, hoy);
  const futuro = periodo.inicio > hoy;
  const c = cuentas(clientes, ingresos, pagos, tramo);
  const antes = cuentas(clientes, ingresos, pagos, previo);

  const vispera = sumarDias(periodo.inicio, -1);
  const mov = movimientoRecurrente(clientes, vispera < tramo.fin ? vispera : tramo.fin, tramo.fin);
  const recurrenteAntes = ingresosRecurrentes(clientes, previo.fin);
  const activos = clientesActivos(clientes, tramo.fin);
  const planes = (Object.keys(NOMBRE_PLAN) as Plan[]).map((plan) => {
    const suyos = clientes.flatMap((x) => suscripcionActiva(x, tramo.fin) ?? []).filter((x) => x.plan === plan);
    return { plan, clientes: suyos.length, recurrente: suyos.reduce((t, x) => t + ingresoMensual(x), 0) };
  });
  const captado = captacion(clientes, c.porCategoria.publicidad, tramo);
  const captadoAntes = captacion(clientes, antes.porCategoria.publicidad, previo);
  const ltv = ltvEstimado(clientes, hoy);

  const meses = porMeses(clientes, ingresos, pagos, futuro ? hoy : tramo.fin, hoy);
  const elegidos = meses.map((m) => m.mes).filter((m) => m >= periodo.inicio && m <= periodo.fin);

  const signo = q.libro === "entradas" ? 1 : q.libro === "salidas" ? -1 : 0;
  const libro = movimientos(clientes, ingresos, gastos, tramo);
  const enLibro = signo === 0 ? libro : libro.filter((m) => Math.sign(m.importe) === signo);
  const proximos = movimientos(clientes, ingresos, gastos, { inicio: sumarDias(hoy, 1), fin: sumarDias(hoy, DIAS_PROXIMOS) }).toReversed();
  const entran = proximos.reduce((t, m) => t + Math.max(0, m.importe), 0);
  const salen = proximos.reduce((t, m) => t + Math.min(0, m.importe), 0);

  const gasto = gastos.find((g) => g.id === q.gasto);
  const ingreso = ingresos.find((i) => i.id === q.ingreso);

  const lineas: Linea[] = [
    { nombre: "Suscripciones", importe: c.suscripciones, antes: antes.suscripciones, mejor: "sube" },
    { nombre: "Otros ingresos", importe: c.otros, antes: antes.otros, mejor: "sube" },
    { nombre: "Facturado", importe: c.facturado, antes: antes.facturado, mejor: "sube", total: true },
    ...(Object.keys(CATEGORIAS) as Categoria[]).map((id) => ({ nombre: CATEGORIAS[id], importe: c.porCategoria[id], antes: antes.porCategoria[id], gasto: true })),
    { nombre: "Gastado", importe: c.gastado, antes: antes.gastado, gasto: true, total: true },
    { nombre: c.beneficio < 0 ? "Pérdida" : "Beneficio", importe: c.beneficio, antes: antes.beneficio, mejor: "sube", total: true },
  ];

  return (
    <>
      <div className="titulo">
        <h1>Facturación</h1>
        <Pasos
          nombre={periodo.nombre}
          anterior={ir(desplazar(periodo, -1).clave)}
          siguiente={ir(desplazar(periodo, 1).clave)}
          volver={periodo.clave === enCurso.clave ? undefined : { texto: "Ir a hoy", href: ir(enCurso.clave) }}
        />
        <div className="filtros" role="group" aria-label="Periodo">
          {(Object.keys(TIPOS) as TipoPeriodo[]).map((t) => (
            <Link key={t} href={ir(periodoDe(t, futuro ? periodo.inicio : tramo.fin).clave)} scroll={false} aria-current={t === periodo.tipo ? "true" : undefined}>
              {TIPOS[t]}
            </Link>
          ))}
        </div>
        <div className="acciones">
          <Link href={abrir({ nuevo: "ingreso" })} scroll={false} className="boton-segundo">Añadir ingreso</Link>
          <Link href={abrir({ nuevo: "gasto" })} scroll={false} className="boton">Añadir gasto</Link>
        </div>
      </div>

      <p className="nota">
        {futuro
          ? "Este periodo aún no ha empezado."
          : `Importes sin IVA, del ${fechaCorta(tramo.inicio)} al ${fechaCorta(tramo.fin)}. «Antes» es del ${fechaCorta(previo.inicio)} al ${fechaCorta(previo.fin)}.`}
      </p>

      <Tablero
        nombre="Cifras del periodo"
        cifras={[
          { nombre: "Facturado", valor: c.facturado, antes: antes.facturado, formato: euros, mejor: "sube" },
          { nombre: "Gastado", valor: c.gastado, antes: antes.gastado, formato: euros },
          { nombre: c.beneficio < 0 ? "Pérdida" : "Beneficio", valor: c.beneficio, antes: antes.beneficio, formato: euros, diferencia: euros, mejor: "sube", destacada: true },
          { nombre: "Margen", valor: c.margen, antes: antes.margen, formato: porcentaje, diferencia: puntos, mejor: "sube" },
          { nombre: "Recurrente al mes", valor: mov.fin, antes: recurrenteAntes, formato: euros, mejor: "sube" },
          { nombre: "Clientes activos", valor: activos, antes: clientesActivos(clientes, previo.fin), formato: numero, diferencia: numero, mejor: "sube" },
          { nombre: "ROAS", valor: c.roas, antes: antes.roas, formato: veces, diferencia: veces, mejor: "sube" },
          { nombre: "Facturado / gastado", valor: c.porEuroGastado, antes: antes.porEuroGastado, formato: veces, diferencia: veces, mejor: "sube" },
        ]}
      />

      <div className="columnas parejas">
        <section className="bloque" aria-labelledby="resultados">
          <h2 id="resultados">Cuenta de resultados</h2>
          <div className="ancha" role="region" aria-label="Cuenta de resultados" tabIndex={0}><table className="compacta">
            <thead>
              <tr>
                <th scope="col">Concepto</th>
                <th scope="col" className="num">Importe</th>
                <th scope="col" className="num solo-ancho">Antes</th>
                <th scope="col" className="num">Cambio</th>
                <th scope="col" className="num solo-ancho">% del gasto</th>
                <th scope="col" className="num">% de lo facturado</th>
              </tr>
            </thead>
            <tbody>
              {lineas.map((l) => (
                <tr key={l.nombre} data-total={l.total || undefined} data-vacia={(l.importe === 0 && l.antes === 0) || undefined}>
                  <th scope="row">{l.nombre}</th>
                  <td className="num">{eurosExactos(l.importe)}</td>
                  <td className="num apagado solo-ancho">{eurosExactos(l.antes)}</td>
                  <td className="num"><Variacion valor={l.importe} antes={l.antes} diferencia={euros} mejor={l.mejor} /></td>
                  <td className="num solo-ancho">{l.gasto && c.gastado > 0 ? porcentaje(l.importe / c.gastado) : "–"}</td>
                  <td className="num">{c.facturado > 0 ? porcentaje(l.importe / c.facturado) : "–"}</td>
                </tr>
              ))}
            </tbody>
          </table></div>
        </section>

        <section className="bloque" aria-labelledby="evolucion">
          <h2 id="evolucion">Facturado y gastado, 12 meses</h2>
          <GraficoCuentas meses={meses} elegidos={elegidos} />
        </section>
      </div>

      <div className="columnas tres parejas">
        <section className="bloque" aria-labelledby="recurrente">
          <h2 id="recurrente">Ingreso recurrente al mes</h2>
          <dl className="desglose">
            <div><dt>Al empezar el periodo</dt><dd className="num">{eurosExactos(mov.inicio)}</dd></div>
            <div><dt>Altas</dt><dd className="num">{conSigno(mov.altas, eurosExactos)}</dd></div>
            <div><dt>Suben de plan</dt><dd className="num">{conSigno(mov.ampliaciones, eurosExactos)}</dd></div>
            <div><dt>Bajan de plan</dt><dd className="num">{eurosExactos(mov.reducciones)}</dd></div>
            <div><dt>Bajas</dt><dd className="num">{eurosExactos(mov.bajas)}</dd></div>
            <div data-total><dt>Al terminar</dt><dd className="num">{eurosExactos(mov.fin)}</dd></div>
            {planes.map((x) => (
              <div key={x.plan}><dt>Plan {NOMBRE_PLAN[x.plan]}<small>{cuenta(x.clientes, "cliente", "clientes")}</small></dt><dd className="num">{eurosExactos(x.recurrente)}</dd></div>
            ))}
          </dl>
        </section>

        <section className="bloque" aria-labelledby="captacion">
          <h2 id="captacion">Captación y valor</h2>
          <dl className="desglose">
            <div><dt>Clientes nuevos<small>Antes, {numero(captadoAntes.nuevos)}</small></dt><dd className="num">{numero(captado.nuevos)}</dd></div>
            <div><dt>Llegados por un anuncio<small>Antes, {numero(captadoAntes.deAnuncio)}</small></dt><dd className="num">{numero(captado.deAnuncio)}</dd></div>
            <div><dt>Gasto en publicidad</dt><dd className="num">{eurosExactos(c.porCategoria.publicidad)}</dd></div>
            <div><dt>Coste por cliente de anuncio<small>Publicidad entre clientes llegados por un anuncio</small></dt><dd className="num">{captado.coste === null ? "–" : eurosExactos(captado.coste)}</dd></div>
            <div><dt>Cuota media al mes<small>Recurrente entre clientes activos</small></dt><dd className="num">{activos > 0 ? eurosExactos(mov.fin / activos) : "–"}</dd></div>
            <div><dt>LTV estimado, hoy<small>{ltv ? `Un cliente dura ${numero(ltv.meses)} meses de media, con ${cuenta(ltv.bajas, "baja", "bajas")}` : "Se calcula a partir de la primera baja"}</small></dt><dd className="num">{ltv ? euros(ltv.valor) : "–"}</dd></div>
          </dl>
        </section>

        <section className="bloque" aria-labelledby="proximos">
          <h2 id="proximos">Próximos {DIAS_PROXIMOS} días</h2>
          <dl className="desglose">
            <div><dt>Entran</dt><dd className="num">{conSigno(entran, eurosExactos)}</dd></div>
            <div><dt>Salen<small>Solo gastos ya apuntados o que se repiten</small></dt><dd className="num">{eurosExactos(salen)}</dd></div>
            <div data-total><dt>Queda</dt><dd className="num">{conSigno(entran + salen, eurosExactos)}</dd></div>
          </dl>
          {proximos.length > 0 && (
            <div className="desplazable corto" role="region" aria-label="Detalle de los próximos cobros y pagos" tabIndex={0}>
              <Libro lista={proximos} abrir={abrir} breve />
            </div>
          )}
        </section>
      </div>

      <section className="bloque" aria-labelledby="meses">
        <h2 id="meses">Mes a mes</h2>
        <p className="nota">Un pago semestral o anual cuenta entero el mes en que se cobra. El recurrente lo reparte entre sus meses.</p>
        <div className="ancha" role="region" aria-label="Mes a mes" tabIndex={0}>
        <table className="compacta">
          <thead>
            <tr>
              <th scope="col">Mes</th><th scope="col" className="num">Facturado</th><th scope="col" className="num">Gastado</th><th scope="col" className="num">Beneficio</th>
              <th scope="col" className="num">Margen</th><th scope="col" className="num">ROAS</th><th scope="col" className="num">Recurrente</th><th scope="col" className="num">Clientes</th>
            </tr>
          </thead>
          <tbody>
            {meses.toReversed().map((m) => (
              <tr key={m.mes} data-elegido={elegidos.includes(m.mes) || undefined}>
                <th scope="row"><Link href={ir(m.mes.slice(0, 7))} scroll={false} prefetch={false} className="enlace-fila">{mayuscula(mesLargo(m.mes))}</Link></th>
                <td className="num">{euros(m.facturado)}</td>
                <td className="num">{euros(m.gastado)}</td>
                <td className="num">{euros(m.facturado - m.gastado)}</td>
                <td className="num">{m.margen === null ? "–" : porcentaje(m.margen)}</td>
                <td className="num">{m.roas === null ? "–" : veces(m.roas)}</td>
                <td className="num">{euros(m.recurrente)}</td>
                <td className="num">{numero(m.activos)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      </section>

      <section className="bloque" aria-labelledby="libro">
        <div className="bloque-cabecera">
          <h2 id="libro">Movimientos del periodo</h2>
          <div className="filtros" role="group" aria-label="Qué movimientos">
            {([[undefined, "Todos", 0], ["entradas", "Entradas", 1], ["salidas", "Salidas", -1]] as const).map(([v, texto, s]) => (
              <Link key={texto} href={ruta("/facturacion", { p, libro: v })} scroll={false} aria-current={s === signo ? "true" : undefined}>
                {texto} <span>{libro.filter((m) => s === 0 || Math.sign(m.importe) === s).length}</span>
              </Link>
            ))}
          </div>
        </div>
        {enLibro.length === 0 ? (
          <p className="vacio">Nada en este periodo. Las suscripciones salen solas desde Clientes; los gastos y otros ingresos se añaden arriba.</p>
        ) : (
          <div className="desplazable" role="region" aria-label="Movimientos del periodo" tabIndex={0}>
            <Libro lista={enLibro} abrir={abrir} />
          </div>
        )}
      </section>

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
