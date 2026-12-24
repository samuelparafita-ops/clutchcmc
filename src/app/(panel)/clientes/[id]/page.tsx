import { ChevronLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { guardarSuscripcion } from "@/acciones/guardar";
import { FormCliente } from "@/componentes/form-cliente";
import { CamposSuscripcion } from "@/componentes/form-suscripcion";
import { Entrada, Formulario } from "@/componentes/formulario";
import { Panel } from "@/componentes/panel";
import { ORIGENES, PERFILES } from "@/config/nombres";
import { NOMBRE_PERIODICIDAD, NOMBRE_PLAN } from "@/config/tarifas";
import * as datos from "@/datos/consultas";
import { hoyEnMadrid } from "@/negocio/fechas";
import { cuenta, eurosExactos, fechaCorta, numero } from "@/negocio/formato";
import { alta, cobros, facturadoA, ingresoMensual, periodoActual, planSiguiente, suscripcionActiva } from "@/negocio/metricas";
import { BorrarCliente } from "./borrar-cliente";

export const metadata: Metadata = { title: "Ficha de cliente" };

export default async function Ficha({ params, searchParams }: PageProps<"/clientes/[id]">) {
  const [{ id }, q, clientes] = await Promise.all([params, searchParams, datos.clientes()]);
  const c = clientes.find((x) => x.id === id);
  if (!c) notFound();
  const hoy = hoyEnMadrid();
  const activa = suscripcionActiva(c, hoy);
  const ultima = activa ?? c.suscripciones.at(-1);
  const inicio = alta(c);
  const corrige = c.suscripciones.find((s) => s.id === q.suscripcion);
  const aqui = `/clientes/${c.id}`;

  const contacto = [
    ["Contacto", c.contacto],
    ["Correo", c.correo && <a href={`mailto:${c.correo}`} className="enlace">{c.correo}</a>],
    ["Teléfono", c.telefono && <a href={`tel:${c.telefono.replace(/[^\d+]/g, "")}`} className="enlace">{c.telefono}</a>],
    ["Ciudad", c.ciudad],
    ["Cómo llegó", ORIGENES[c.origen]],
    ["Profesionales", c.profesionales === null ? "" : numero(c.profesionales)],
    ["Atletas", c.atletas === null ? "" : numero(c.atletas)],
  ] as const;

  return (
    <>
      <div className="titulo">
        <div>
          <Link href="/clientes" className="volver"><ChevronLeft size={16} aria-hidden="true" />Clientes</Link>
          <h1>{c.nombre}</h1>
          <p>{PERFILES[c.perfil]}{c.cobro_fallido && activa ? <> <span className="estado" data-tono="alerta">Cobro fallido</span></> : null}</p>
        </div>
        <div className="acciones">
          <Link href={`${aqui}?editar`} scroll={false} className="boton-segundo">Editar datos</Link>
          <Link href={`${aqui}?plan`} scroll={false} className="boton">{activa ? "Cambiar de plan" : "Nueva suscripción"}</Link>
        </div>
      </div>

      <dl className="cifras">
        <div>
          <dt>LTV hasta hoy</dt>
          <dd className="num">{eurosExactos(facturadoA(c, hoy))}</dd>
          <dd>{cuenta(c.suscripciones.flatMap((s) => cobros(s, hoy)).length, "pago", "pagos")}, sin IVA</dd>
        </div>
        <div>
          <dt>Paga al mes</dt>
          <dd className="num">{activa ? eurosExactos(ingresoMensual(activa)) : "–"}</dd>
          <dd>{ultima ? `${activa ? "" : "Tenía "}${NOMBRE_PLAN[ultima.plan]} ${NOMBRE_PERIODICIDAD[ultima.periodicidad].toLowerCase()}` : "Sin plan"}</dd>
        </div>
        <div>
          <dt>{activa ? (!activa.fin ? "Se renueva" : planSiguiente(c, activa) ? "Cambia de plan" : "Baja") : "Estado"}</dt>
          <dd className="num">{activa ? fechaCorta(activa.fin ?? periodoActual(activa, hoy).hasta) : ultima && ultima.inicio > hoy ? "Por empezar" : "Baja"}</dd>
          <dd>{inicio ? `Alta el ${fechaCorta(inicio)}` : ""}</dd>
        </div>
      </dl>

      <div className="columnas">
        <section className="bloque" aria-labelledby="suscripciones">
          <h2 id="suscripciones">Suscripciones</h2>
          <p className="nota">Para una baja, abre la suscripción y pon la fecha. Así se conserva lo ya facturado.</p>
          <ul className="lista">
            {c.suscripciones.toReversed().map((s) => (
              <li key={s.id}>
                <Link href={`${aqui}?suscripcion=${s.id}`} scroll={false}>
                  <span>
                    <strong>{NOMBRE_PLAN[s.plan]} {NOMBRE_PERIODICIDAD[s.periodicidad].toLowerCase()}</strong>
                    <small>{fechaCorta(s.inicio)} {s.fin ? `a ${fechaCorta(s.fin)}` : "hasta ahora"}</small>
                  </span>
                  <span className="num">{eurosExactos(s.importe)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className="bloque" aria-labelledby="datos">
          <h2 id="datos">Datos</h2>
          <dl className="ficha">
            {contacto.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v || <span className="apagado">Sin apuntar</span>}</dd></div>)}
          </dl>
          {c.notas && <p className="notas">{c.notas}</p>}
          <BorrarCliente id={c.id} />
        </section>
      </div>

      {q.editar !== undefined && <Panel titulo="Editar datos" volver={aqui}><FormCliente cliente={c} hoy={hoy} /></Panel>}
      {q.plan !== undefined && (
        <Panel titulo={activa ? "Cambiar de plan" : "Nueva suscripción"} volver={aqui}>
          <Formulario accion={guardarSuscripcion} boton={activa ? "Cambiar de plan" : "Añadir suscripción"}>
            {activa && <p className="nota">La suscripción actual termina el día en que empieza la nueva.</p>}
            <input type="hidden" name="cliente_id" value={c.id} />
            <CamposSuscripcion de={ultima} inicio={activa ? periodoActual(activa, hoy).hasta : hoy} etiquetaInicio="Empieza el" />
          </Formulario>
        </Panel>
      )}
      {corrige && (
        <Panel key={corrige.id} titulo="Suscripción" volver={aqui}>
          <Formulario
            accion={guardarSuscripcion}
            boton="Guardar cambios"
            borra={c.suscripciones.length > 1 ? { tabla: "suscripciones", id: corrige.id, aviso: "Se borra también lo que facturó." } : undefined}
          >
            <input type="hidden" name="id" value={corrige.id} />
            <input type="hidden" name="cliente_id" value={c.id} />
            <CamposSuscripcion de={corrige} inicio={corrige.inicio} etiquetaInicio="Empezó el" />
            <Entrada nombre="fin" etiqueta="Fecha de baja (opcional)" type="date" defaultValue={corrige.fin ?? ""} ayuda="Primer día sin servicio." />
          </Formulario>
        </Panel>
      )}
    </>
  );
}
