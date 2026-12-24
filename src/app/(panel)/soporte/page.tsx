import type { Metadata } from "next";
import Link from "next/link";
import { guardarIncidencia } from "@/acciones/guardar";
import { AreaTexto, Formulario, Opciones } from "@/componentes/formulario";
import { Panel } from "@/componentes/panel";
import { Personas } from "@/componentes/personas";
import { ruta, uno } from "@/componentes/ruta";
import { ASIGNACIONES, CATEGORIAS_SOPORTE, ESTADOS_INCIDENCIA, GRAVEDADES, USUARIOS } from "@/config/nombres";
import * as datos from "@/datos/consultas";
import { cuenta, duracion, fechaHora, numero, porcentaje } from "@/negocio/formato";
import { cifras, porUrgencia } from "@/negocio/soporte";
import type { CategoriaSoporte, Incidencia } from "@/negocio/tipos";

export const metadata: Metadata = { title: "Soporte" };

const DIAS = 30;
const TONOS = { abierta: "neutro", escalada: "alerta", resuelta: "bien" } as const;

const VISTAS = [
  { ver: "pendientes", nombre: "Pendientes", incluye: (i: Incidencia) => i.estado !== "resuelta", vacio: "Nada pendiente. Cuando el bot registre una incidencia, aparecerá aquí." },
  { ver: "resueltas", nombre: "Resueltas", incluye: (i: Incidencia) => i.estado === "resuelta", vacio: "Todavía no se ha resuelto ninguna." },
  { ver: "todas", nombre: "Todas", incluye: () => true, vacio: "Aún no hay incidencias. Llegarán solas cuando conectéis el bot de la app." },
];

const quien = (i: Incidencia) => (i.resuelta_por === "bot" ? "el bot" : i.resuelta_por ? USUARIOS[i.resuelta_por] : "");

export default async function Soporte({ searchParams }: PageProps<"/soporte">) {
  const [q, incidencias, clientes] = await Promise.all([searchParams, datos.incidencias(), datos.clientes()]);
  const vista = VISTAS.find((v) => v.ver === q.ver) ?? VISTAS[0]!;
  const categoria = typeof q.tema === "string" && Object.hasOwn(CATEGORIAS_SOPORTE, q.tema) ? (q.tema as CategoriaSoporte) : undefined;
  const ver = vista === VISTAS[0] ? undefined : vista.ver;
  const aqui = ruta("/soporte", { ver, tema: categoria });
  const ahora = new Date();
  const desde = new Date(ahora.getTime() - DIAS * 86_400_000);
  const c = cifras(incidencias, desde);

  const delTema = incidencias.filter((i) => !categoria || i.categoria === categoria);
  const visibles = delTema.filter(vista.incluye);
  if (vista === VISTAS[0]) visibles.sort(porUrgencia);

  const temas = (Object.keys(CATEGORIAS_SOPORTE) as CategoriaSoporte[])
    .map((id) => ({ id, n: incidencias.filter((i) => i.categoria === id && i.abierta >= desde).length }))
    .filter((t) => t.n > 0)
    .sort((a, b) => b.n - a.n);

  const porCorreo = new Map(clientes.filter((x) => x.correo).map((x) => [x.correo.toLowerCase(), x]));
  const cliente = (i: Incidencia) => porCorreo.get(i.correo.toLowerCase());
  const abierta = incidencias.find((i) => i.id === uno(q.incidencia));
  const suCliente = abierta && cliente(abierta);

  return (
    <>
      <div className="titulo"><h1>Soporte</h1></div>

      <dl className="cifras">
        <div><dt>Os necesitan</dt><dd className="num">{numero(c.escaladas)}</dd><dd>{cuenta(c.pendientes, "incidencia pendiente", "incidencias pendientes")} en total</dd></div>
        <div>
          <dt>Resueltas por el bot</dt>
          <dd className="num">{c.resueltas ? porcentaje(c.porBot / c.resueltas) : "–"}</dd>
          <dd>{c.resueltas ? `${numero(c.porBot)} de ${numero(c.resueltas)}, últimos ${DIAS} días` : `Ninguna resuelta en ${DIAS} días`}</dd>
        </div>
        <div>
          <dt>Tiempo hasta resolver</dt>
          <dd className="num">{c.minutos === null ? "–" : duracion(c.minutos)}</dd>
          <dd>{c.minutos === null ? "Se calcula con la primera resuelta" : `La mitad se resuelve antes, últimos ${DIAS} días`}</dd>
        </div>
      </dl>

      <div className="columnas">
        <section className="bloque" aria-label="Incidencias">
          <div className="filtros" role="group" aria-label="Filtrar incidencias">
            {VISTAS.map((v) => (
              <Link key={v.ver} href={ruta("/soporte", { ver: v === VISTAS[0] ? undefined : v.ver, tema: categoria })} scroll={false} aria-current={v === vista ? "true" : undefined}>
                {v.nombre} <span>{delTema.filter(v.incluye).length}</span>
              </Link>
            ))}
          </div>
          {categoria && <p className="nota filtro-tema">Solo {CATEGORIAS_SOPORTE[categoria].toLowerCase()}. <Link href={ruta("/soporte", { ver })} scroll={false} className="enlace">Ver todos los temas</Link></p>}
          {visibles.length === 0 ? (
            <p className="vacio">{categoria ? "Ninguna de este tema en esta vista." : vista.vacio}</p>
          ) : (
            <table className="apilable incidencias">
              <thead>
                <tr><th scope="col">Incidencia</th><th scope="col">Estado</th><th scope="col">Gravedad</th><th scope="col">{vista.ver === "resueltas" ? "Resuelta" : "Abierta"}</th><th scope="col">La lleva</th></tr>
              </thead>
              <tbody>
                {visibles.map((i) => (
                  <tr key={i.id}>
                    <th scope="row">
                      <Link href={ruta("/soporte", { ver, tema: categoria, incidencia: i.id })} scroll={false} prefetch={false} className="enlace-fila">{i.titulo}</Link>
                      <small>{CATEGORIAS_SOPORTE[i.categoria]}{(cliente(i)?.nombre || i.correo) && `, ${cliente(i)?.nombre ?? i.correo}`}</small>
                    </th>
                    <td data-campo="Estado"><span className="estado" data-tono={TONOS[i.estado]}>{ESTADOS_INCIDENCIA[i.estado]}</span></td>
                    <td data-campo="Gravedad" className={i.gravedad === "alta" ? "gravedad-alta" : undefined}>{GRAVEDADES[i.gravedad]}</td>
                    <td data-campo={vista.ver === "resueltas" ? "Resuelta" : "Abierta"}>
                      {vista.ver === "resueltas" && i.resuelta ? (
                        <span>{fechaHora(i.resuelta)}<small>Por {quien(i)}</small></span>
                      ) : (
                        <span>{fechaHora(i.abierta)}<small>{i.resuelta ? `Resuelta por ${quien(i)}` : `Hace ${duracion((ahora.getTime() - i.abierta.getTime()) / 60_000)}`}</small></span>
                      )}
                    </td>
                    <td data-campo="La lleva">{i.asignada ? <Personas quien={i.asignada} /> : i.estado === "escalada" ? "Nadie" : "Bot"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        <section className="bloque" aria-labelledby="temas">
          <h2 id="temas">Temas más frecuentes</h2>
          <p className="nota">Incidencias abiertas en los últimos {DIAS} días.</p>
          {temas.length === 0 ? <p className="vacio">Sin incidencias en este tiempo.</p> : (
            <ul className="lista temas">
              {temas.map((t) => (
                <li key={t.id}>
                  <Link href={ruta("/soporte", { ver: "todas", tema: t.id })} scroll={false} aria-current={t.id === categoria ? "true" : undefined}>
                    <span>{CATEGORIAS_SOPORTE[t.id]}<i aria-hidden="true" style={{ width: `${(t.n / temas[0]!.n) * 100}%` }} /></span>
                    <span className="num">{numero(t.n)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {abierta && (
        <Panel key={abierta.id} titulo="Incidencia" volver={aqui}>
          <div className="incidencia">
            <h3>{abierta.titulo}</h3>
            {abierta.resumen && <p>{abierta.resumen}</p>}
            <dl className="ficha">
              <div><dt>Cliente</dt><dd>{suCliente ? <Link href={`/clientes/${suCliente.id}`} className="enlace">{suCliente.nombre}</Link> : <span className="apagado">{abierta.correo ? "No está en Clientes" : "Sin identificar"}</span>}</dd></div>
              {abierta.correo && <div><dt>Correo</dt><dd><a href={`mailto:${encodeURIComponent(abierta.correo).replace("%40", "@")}`} className="enlace">{abierta.correo}</a></dd></div>}
              <div><dt>Gravedad</dt><dd>{GRAVEDADES[abierta.gravedad]}</dd></div>
              <div><dt>Tema</dt><dd>{CATEGORIAS_SOPORTE[abierta.categoria]}</dd></div>
              {abierta.apartado && <div><dt>Apartado</dt><dd>{abierta.apartado}</dd></div>}
              <div><dt>Abierta</dt><dd>{fechaHora(abierta.abierta)}</dd></div>
              {abierta.resuelta && <div><dt>Resuelta</dt><dd>{fechaHora(abierta.resuelta)}, por {quien(abierta)}</dd></div>}
              {(abierta.dispositivo || abierta.version) && <div><dt>Desde</dt><dd>{[abierta.dispositivo, abierta.version && `versión ${abierta.version}`].filter(Boolean).join(", ")}</dd></div>}
              <div><dt>Referencia</dt><dd><code>{abierta.referencia}</code></dd></div>
            </dl>
          </div>
          <Formulario accion={guardarIncidencia} boton="Guardar cambios" borra={{ tabla: "incidencias", id: abierta.id }}>
            <input type="hidden" name="id" value={abierta.id} />
            <Opciones nombre="estado" etiqueta="Estado" opciones={ESTADOS_INCIDENCIA} valor={abierta.estado} />
            <Opciones nombre="asignada" etiqueta="Quién la lleva" opciones={{ nadie: "Nadie", ...ASIGNACIONES }} valor={abierta.asignada ?? "nadie"} />
            <AreaTexto nombre="solucion" etiqueta="Qué se ha hecho" defaultValue={abierta.solucion} />
            <AreaTexto nombre="notas" etiqueta="Notas internas" defaultValue={abierta.notas} ayuda="No las ve el cliente ni el bot. No escribas datos de salud de atletas." />
          </Formulario>
        </Panel>
      )}
    </>
  );
}
