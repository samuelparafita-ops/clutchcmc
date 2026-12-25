import type { Metadata } from "next";
import Link from "next/link";
import { exigirUsuario } from "@/acceso/sesion";
import { guardarLiquidacion } from "@/acciones/guardar";
import { FormGasto } from "@/componentes/form-gasto";
import { Entrada, Formulario, Opciones } from "@/componentes/formulario";
import { Marcador } from "@/componentes/marcador";
import { Panel } from "@/componentes/panel";
import { Personas } from "@/componentes/personas";
import { ruta, uno } from "@/componentes/ruta";
import { USUARIOS } from "@/config/nombres";
import * as datos from "@/datos/consultas";
import { caja, partes } from "@/negocio/caja";
import { apuntes } from "@/negocio/cuentas";
import { hoyEnMadrid } from "@/negocio/fechas";
import { eurosExactos, fechaCorta, paraCampo } from "@/negocio/formato";
import type { UsuarioId } from "@/negocio/tipos";

export const metadata: Metadata = { title: "Caja interna" };

export default async function Caja({ searchParams }: PageProps<"/caja">) {
  const [q, usuario, gastos, liquidaciones] = await Promise.all([
    searchParams, exigirUsuario(), datos.gastos(), datos.liquidaciones(),
  ]);
  const hoy = hoyEnMadrid();
  const quien = q.quien === "samu" || q.quien === "fabian" ? q.quien : undefined;
  const aqui = ruta("/caja", { quien });
  const abrir = (extra: Record<string, string>) => ruta("/caja", { quien, ...extra });

  const pagos = apuntes(gastos, hoy).filter((a) => a.gasto.pagado_por !== "empresa");
  const c = caja(pagos, liquidaciones);
  const visibles = pagos.filter((a) => !quien || a.gasto.pagado_por === quien);
  const gasto = gastos.find((g) => g.id === uno(q.gasto));
  const pago = liquidaciones.find((l) => l.id === uno(q.pago));
  const lado = (u: UsuarioId) => ({
    titulo: `${USUARIOS[u]} ha puesto`,
    cifra: eurosExactos(c.puesto[u]),
    nota: `Le tocan ${eurosExactos(c.toca[u])}${c.devuelto[u] ? ` y ha devuelto ${eurosExactos(c.devuelto[u])}` : ""}`,
  });

  return (
    <>
      <div className="titulo">
        <h1>Caja interna</h1>
        <div className="acciones">
          <Link href={abrir({ nuevo: "pago" })} scroll={false} className="boton-segundo">Registrar devolución</Link>
          <Link href={abrir({ nuevo: "gasto" })} scroll={false} className="boton">Añadir gasto</Link>
        </div>
      </div>

      <Marcador
        nombre="Quién debe a quién"
        izquierda={lado("samu")}
        centro={
          c.deuda
            ? { titulo: `${USUARIOS[c.deuda.de]} debe a ${USUARIOS[c.deuda.a]}`, cifra: eurosExactos(c.deuda.importe), nota: "Contando todos los gastos y devoluciones hasta hoy" }
            : { titulo: "Estáis en paz", cifra: eurosExactos(0), nota: "Nadie debe nada" }
        }
        derecha={lado("fabian")}
      />

      <div className="columnas">
        <section className="bloque" aria-labelledby="puestos">
          <div className="bloque-cabecera">
            <h2 id="puestos">Gastos pagados de vuestro bolsillo</h2>
            <div className="filtros" role="group" aria-label="Quién lo pagó">
              {([[undefined, "Todos"], ["samu", "Samu"], ["fabian", "Fabián"]] as const).map(([v, texto]) => (
                <Link key={texto} href={ruta("/caja", { quien: v })} scroll={false} aria-current={v === quien ? "true" : undefined}>{texto}</Link>
              ))}
            </div>
          </div>
          {visibles.length === 0 ? (
            <p className="vacio">Aquí van los gastos de Clutch que adelantáis vosotros. Apunta el primero y verás cuánto os toca a cada uno.</p>
          ) : (
            <table className="apilable">
              <thead>
                <tr>
                  <th scope="col">Gasto</th>
                  <th scope="col">Lo pagó</th>
                  <th scope="col" className="num">Total con IVA</th>
                  <th scope="col" className="num">Toca a Samu</th>
                  <th scope="col" className="num">Toca a Fabián</th>
                </tr>
              </thead>
              <tbody>
                {visibles.map(({ gasto: g, fecha }) => {
                  const p = partes(g);
                  return (
                    <tr key={`${g.id}-${fecha}`}>
                      <th scope="row">
                        <Link href={abrir({ gasto: g.id })} scroll={false} prefetch={false} className="enlace-fila">{g.concepto}</Link>
                        <small>{fechaCorta(fecha)}{g.repite === "mensual" ? ", cada mes" : g.repite === "anual" ? ", cada año" : ""}</small>
                      </th>
                      <td data-campo="Lo pagó"><span className="persona-nombre"><Personas quien={g.pagado_por as UsuarioId} /><span aria-hidden="true">{USUARIOS[g.pagado_por as UsuarioId]}</span></span></td>
                      <td data-campo="Total con IVA" className="num">{eurosExactos(g.total)}</td>
                      <td data-campo="Toca a Samu" className="num">{eurosExactos(p.samu)}</td>
                      <td data-campo="Toca a Fabián" className="num">{eurosExactos(p.fabian)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </section>

        <section className="bloque" aria-labelledby="devoluciones">
          <h2 id="devoluciones">Devoluciones</h2>
          {liquidaciones.length === 0 ? (
            <p className="vacio">Cuando uno le pague al otro, regístralo aquí y la deuda se ajusta.</p>
          ) : (
            <ul className="lista">
              {liquidaciones.map((l) => (
                <li key={l.id}>
                  <Link href={abrir({ pago: l.id })} scroll={false} prefetch={false}>
                    <span><strong>{USUARIOS[l.de]} a {USUARIOS[l.de === "samu" ? "fabian" : "samu"]}</strong><small>{fechaCorta(l.fecha)}{l.nota && `, ${l.nota}`}</small></span>
                    <span className="num">{eurosExactos(l.importe)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {(q.nuevo === "gasto" || gasto) && (
        <Panel key={gasto?.id ?? "gasto"} titulo={gasto ? "Editar gasto" : "Añadir gasto"} volver={aqui}>
          <FormGasto gasto={gasto} hoy={hoy} paga={usuario.id} />
        </Panel>
      )}
      {(q.nuevo === "pago" || pago) && (
        <Panel key={pago?.id ?? "pago"} titulo={pago ? "Editar devolución" : "Registrar devolución"} volver={aqui}>
          <Formulario accion={guardarLiquidacion} boton={pago ? "Guardar cambios" : "Registrar devolución"} borra={pago && { tabla: "liquidaciones", id: pago.id }}>
            <input type="hidden" name="id" value={pago?.id ?? ""} />
            <Opciones nombre="de" etiqueta="Quién paga" opciones={USUARIOS} valor={pago?.de ?? c.deuda?.de ?? usuario.id} />
            <Entrada nombre="importe" etiqueta="Importe" sufijo="€" inputMode="decimal" defaultValue={pago ? paraCampo(pago.importe) : c.deuda ? paraCampo(c.deuda.importe) : undefined} />
            <Entrada nombre="fecha" etiqueta="Fecha" type="date" defaultValue={pago?.fecha ?? hoy} />
            <Entrada nombre="nota" etiqueta="Nota (opcional)" placeholder="Bizum" defaultValue={pago?.nota} />
          </Formulario>
        </Panel>
      )}
    </>
  );
}
