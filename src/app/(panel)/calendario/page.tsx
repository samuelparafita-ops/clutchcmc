import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { exigirUsuario } from "@/acceso/sesion";
import { guardarTarea } from "@/acciones/guardar";
import { AreaTexto, Entrada, Formulario, Opciones } from "@/componentes/formulario";
import { leerMes, PasosMes, RejillaMes } from "@/componentes/mes";
import { Panel } from "@/componentes/panel";
import { Personas } from "@/componentes/personas";
import { ruta, uno } from "@/componentes/ruta";
import { ASIGNACIONES, TIPOS_TAREA } from "@/config/nombres";
import * as datos from "@/datos/consultas";
import { hoyEnMadrid, sumarDias } from "@/negocio/fechas";
import { esFecha } from "@/negocio/formularios";
import { diaLargo } from "@/negocio/formato";
import type { Tarea } from "@/negocio/tipos";
import { Hecha } from "./hecha";

export const metadata: Metadata = { title: "Calendario" };

const SEMANA_VISTA = 7;

export default async function Calendario({ searchParams }: PageProps<"/calendario">) {
  const [q, usuario, todas] = await Promise.all([searchParams, exigirUsuario(), datos.tareas()]);
  const hoy = hoyEnMadrid();
  const m = uno(q.mes);
  const mes = leerMes(m, hoy);
  const quien = q.quien === "samu" || q.quien === "fabian" ? q.quien : undefined;
  const aqui = ruta("/calendario", { mes: m, quien });
  const abrir = (extra: Record<string, string>) => ruta("/calendario", { mes: m, quien, ...extra });

  // Lo asignado a ambos también es de cada uno.
  const tareas = todas.filter((t) => !quien || t.asignada === quien || t.asignada === "ambos");
  const pendientes = tareas.filter((t) => !t.hecha);
  const limite = sumarDias(hoy, SEMANA_VISTA);
  const grupos = [
    { nombre: "Atrasado", tareas: pendientes.filter((t) => t.fecha < hoy) },
    { nombre: "Hoy", tareas: pendientes.filter((t) => t.fecha === hoy) },
    { nombre: "Próximos 7 días", tareas: pendientes.filter((t) => t.fecha > hoy && t.fecha <= limite) },
  ].filter((g) => g.tareas.length > 0);

  const dias = new Map<string, ReactNode>();
  for (const [fecha, lista] of Map.groupBy(tareas, (t) => t.fecha)) {
    dias.set(fecha, (
      <ul>
        {lista.map((t) => (
          <li key={t.id}>
            <Link
              href={abrir({ tarea: t.id })}
              scroll={false}
              prefetch={false}
              className="ficha-dia"
              data-hecha={t.hecha || undefined}
              data-atrasada={(!t.hecha && t.fecha < hoy) || undefined}
            >
              <span className="ficha-dia-titulo">{t.titulo}</span>
              <span className="ficha-dia-pie">
                <span>{t.hora || TIPOS_TAREA[t.tipo]}{t.hecha && <span className="oculto">, hecha</span>}</span>
                <Personas quien={t.asignada} />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    ));
  }

  const tarea = todas.find((t) => t.id === q.tarea);
  const dia = uno(q.nuevo);

  const linea = (t: Tarea) => (
    <li key={t.id}>
      <Hecha id={t.id} titulo={t.titulo} />
      <Link href={abrir({ tarea: t.id })} scroll={false} prefetch={false}>
        <strong>{t.titulo}</strong>
        <small>{TIPOS_TAREA[t.tipo]}, {diaLargo(t.fecha)}{t.hora && `, ${t.hora}`}</small>
      </Link>
      <Personas quien={t.asignada} />
    </li>
  );

  return (
    <>
      <div className="titulo">
        <h1>Calendario</h1>
        <Link href={abrir({ nuevo: "hoy" })} scroll={false} className="boton">Añadir tarea</Link>
      </div>

      <div className="barra">
        <PasosMes mes={mes} hoy={hoy} href={(v) => ruta("/calendario", { mes: v, quien })} />
        <div className="filtros" role="group" aria-label="De quién">
          {([[undefined, "Todo"], ["samu", "Samu"], ["fabian", "Fabián"]] as const).map(([v, texto]) => (
            <Link key={texto} href={ruta("/calendario", { mes: m, quien: v })} scroll={false} aria-current={v === quien ? "true" : undefined}>{texto}</Link>
          ))}
        </div>
      </div>

      <div className="agenda">
        <section className="bloque pendiente" aria-labelledby="pendiente">
          <h2 id="pendiente">Por hacer</h2>
          {grupos.length === 0 ? (
            <p className="vacio">Nada pendiente en los próximos 7 días.</p>
          ) : grupos.map((g) => (
            <div key={g.nombre} data-atrasado={g.nombre === "Atrasado" || undefined}>
              <h3>{g.nombre}</h3>
              <ul className="tareas">{g.tareas.map(linea)}</ul>
            </div>
          ))}
        </section>
        <section aria-label="Mes">
          <RejillaMes
            mes={mes}
            hoy={hoy}
            dias={dias}
            anadir={{ texto: "Añadir tarea", href: (d) => abrir({ nuevo: d }) }}
            vacio="Este mes está libre. Pulsa un día para añadir una tarea o un plazo."
          />
        </section>
      </div>

      {(dia || tarea) && (
        <Panel key={tarea?.id ?? dia} titulo={tarea ? "Editar tarea" : "Añadir tarea"} volver={aqui}>
          <Formulario accion={guardarTarea} boton={tarea ? "Guardar cambios" : "Añadir tarea"} borra={tarea && { tabla: "tareas", id: tarea.id }}>
            <input type="hidden" name="id" value={tarea?.id ?? ""} />
            <Entrada nombre="titulo" etiqueta="Qué hay que hacer" defaultValue={tarea?.titulo} />
            <Opciones nombre="tipo" etiqueta="Tipo" opciones={TIPOS_TAREA} valor={tarea?.tipo ?? "tarea"} ayuda="Un plazo es una fecha límite." />
            <Opciones nombre="asignada" etiqueta="Para quién" opciones={ASIGNACIONES} valor={tarea?.asignada ?? quien ?? usuario.id} />
            <div className="campos">
              <Entrada nombre="fecha" etiqueta="Fecha" type="date" defaultValue={tarea?.fecha ?? (dia && esFecha(dia) ? dia : hoy)} />
              <Entrada nombre="hora" etiqueta="Hora (opcional)" type="time" defaultValue={tarea?.hora} />
            </div>
            <AreaTexto nombre="notas" etiqueta="Notas" defaultValue={tarea?.notas} />
            {tarea && <Hecha id={tarea.id} titulo={tarea.titulo} hecha={tarea.hecha} conTexto />}
          </Formulario>
        </Panel>
      )}
    </>
  );
}
