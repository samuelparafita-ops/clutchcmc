import Link from "next/link";
import { Fragment } from "react";
import { Personas } from "@/componentes/personas";
import { ESTADOS_PUBLICACION, FORMATOS, REDES } from "@/config/nombres";
import { cuenta, diaSemana, mayuscula, mesLargo } from "@/negocio/formato";
import { sinResultados } from "@/negocio/rendimiento";
import type { Fecha, Publicacion, Red } from "@/negocio/tipos";

const pendiente = (p: Publicacion) => p.estado !== "publicada";

/** Todo el contenido en vertical. Arriba lo más lejano; una línea marca el día de hoy. */
export function Lista({ piezas, red, hoy, estado, enlace }: {
  piezas: Publicacion[]; red: Red; hoy: Fecha; estado: string | undefined; enlace: (extra?: Record<string, string | undefined>) => string;
}) {
  const vistas = [
    { estado: undefined, nombre: "Todo", lista: piezas.toReversed() },
    // Aquí interesa qué toca antes, así que va de lo más cercano a lo más lejano.
    { estado: "pendiente", nombre: "Por publicar", lista: piezas.filter(pendiente) },
    { estado: "publicada", nombre: "Publicado", lista: piezas.filter((p) => !pendiente(p)).toReversed() },
  ];
  const vista = vistas.find((v) => v.estado === estado) ?? vistas[0]!;
  const primeraPasada = vista.estado ? undefined : vista.lista.find((p) => p.fecha <= hoy);
  const meses = [...Map.groupBy(vista.lista, (p) => p.fecha.slice(0, 7))];

  return (
    <section className="bloque" aria-label={`Contenido de ${REDES[red]}`}>
      <div className="bloque-cabecera">
        <div className="filtros" role="group" aria-label="Qué contenido">
          {vistas.map((v) => (
            <Link key={v.nombre} href={enlace({ estado: v.estado })} scroll={false} aria-current={v === vista ? "true" : undefined}>
              {v.nombre} <span>{v.lista.length}</span>
            </Link>
          ))}
        </div>
        <ul className="leyenda">
          {Object.entries(ESTADOS_PUBLICACION).map(([v, t]) => <li key={v} className="etapa" data-estado={v}>{t}</li>)}
        </ul>
      </div>

      {vista.lista.length === 0 ? (
        <p className="vacio">{vista.estado === "publicada" ? "Aún no hay nada publicado. Cambia el estado de una pieza a «Publicada» cuando salga." : `Nada previsto en ${REDES[red]}. Añade la primera pieza con su fecha y se colocará sola.`}</p>
      ) : (
        <table className="compacta contenido">
          <thead>
            <tr><th scope="col">Día</th><th scope="col">Hora</th><th scope="col">Pieza</th><th scope="col">Tipo</th><th scope="col">Formato</th><th scope="col">Estado</th><th scope="col">Lo lleva</th></tr>
          </thead>
          {meses.map(([mes, lista]) => (
            <tbody key={mes}>
              <tr className="grupo-mes"><th colSpan={7} scope="rowgroup">{mayuscula(mesLargo(`${mes}-01`))} <span>{cuenta(lista.length, "pieza", "piezas")}</span></th></tr>
              {lista.map((p) => (
                <Fragment key={p.id}>
                  {p === primeraPasada && p.fecha < hoy && <tr className="linea-hoy"><td colSpan={7}>Hoy, {diaSemana(hoy)}</td></tr>}
                  <tr data-hoy={p.fecha === hoy || undefined}>
                    <td className="fecha">{p.fecha === hoy ? "Hoy, " : ""}{diaSemana(p.fecha)}</td>
                    <td className="num-izquierda">{p.hora || "–"}</td>
                    <th scope="row">
                      <Link href={enlace({ pieza: p.id })} scroll={false} prefetch={false} className="enlace-fila">{p.titulo}</Link>
                      {pendiente(p) && p.fecha < hoy && <small className="aviso">Ya ha pasado su fecha y sigue sin publicar</small>}
                      {!pendiente(p) && sinResultados(p) && <small>Faltan sus resultados</small>}
                    </th>
                    <td>{p.tipo === "anuncio" ? "Anuncio" : "Publicación"}</td>
                    <td>{FORMATOS[p.formato]}</td>
                    <td><span className="etapa" data-estado={p.estado}>{ESTADOS_PUBLICACION[p.estado]}</span></td>
                    <td><Personas quien={p.responsable} /></td>
                  </tr>
                </Fragment>
              ))}
            </tbody>
          ))}
        </table>
      )}
    </section>
  );
}
