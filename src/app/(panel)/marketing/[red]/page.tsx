import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { exigirUsuario } from "@/acceso/sesion";
import { guardarPublicacion } from "@/acciones/guardar";
import { AreaTexto, Entrada, Formulario, Opciones, Selector } from "@/componentes/formulario";
import { leerMes, PasosMes, RejillaMes } from "@/componentes/mes";
import { Panel } from "@/componentes/panel";
import { Personas } from "@/componentes/personas";
import { ruta, uno } from "@/componentes/ruta";
import { ASIGNACIONES, ESTADOS_PUBLICACION, FORMATOS, FORMATOS_RED, REDES } from "@/config/nombres";
import * as datos from "@/datos/consultas";
import { hoyEnMadrid } from "@/negocio/fechas";
import { esFecha } from "@/negocio/formularios";
import { cuenta, diaMes, euros, eurosExactos, mesLargo, numero, paraCampo, porcentaje } from "@/negocio/formato";
import { costeClic, costeContacto, ctr, interaccion, mejor, ratioConjunto, suma } from "@/negocio/rendimiento";
import type { Publicacion, Red } from "@/negocio/tipos";

export async function generateMetadata({ params }: PageProps<"/marketing/[red]">): Promise<Metadata> {
  const { red } = await params;
  return { title: `Marketing, ${REDES[red as Red] ?? ""}` };
}

const dato = (n: number | null, formato: (n: number) => string) => (n === null ? "–" : formato(n));

export default async function MarketingRed({ params, searchParams }: PageProps<"/marketing/[red]">) {
  const [{ red: r }, q] = await Promise.all([params, searchParams]);
  if (!Object.hasOwn(REDES, r)) notFound();
  const red = r as Red;
  const [usuario, todas] = await Promise.all([exigirUsuario(), datos.publicaciones(red)]);
  const hoy = hoyEnMadrid();
  const m = uno(q.mes);
  const mes = leerMes(m, hoy);
  const base = `/marketing/${red}`;
  const aqui = ruta(base, { mes: m });
  const abrir = (extra: Record<string, string>) => ruta(base, { mes: m, ...extra });

  const delMes = todas.filter((p) => p.fecha.slice(0, 7) === mes.slice(0, 7));
  const publicadas = delMes.filter((p) => p.estado === "publicada");
  const organicas = publicadas.filter((p) => p.tipo === "organica");
  const anuncios = publicadas.filter((p) => p.tipo === "anuncio");
  const sinDatos = publicadas.filter((p) => p.alcance === null && p.impresiones === null);
  const mejorOrganica = mejor(organicas, interaccion);
  const mejorAnuncio = mejor(anuncios, costeContacto, true);

  const dias = new Map<string, ReactNode>();
  for (const [fecha, lista] of Map.groupBy(todas, (p) => p.fecha)) {
    dias.set(fecha, (
      <ul>
        {lista.map((p) => (
          <li key={p.id}>
            <Link href={abrir({ pieza: p.id })} scroll={false} prefetch={false} className="ficha-dia" data-estado={p.estado}>
              <span className="ficha-dia-titulo">{p.titulo}</span>
              <span className="ficha-dia-pie">
                <span>{p.tipo === "anuncio" ? "Anuncio" : FORMATOS[p.formato]}<span className="oculto">, {ESTADOS_PUBLICACION[p.estado]}</span></span>
                <Personas quien={p.responsable} />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    ));
  }

  const pieza = todas.find((p) => p.id === q.pieza);
  const dia = uno(q.nuevo);
  const titulo = (p: Publicacion) => (
    <th scope="row">
      <Link href={abrir({ pieza: p.id })} scroll={false} prefetch={false} className="enlace-fila">{p.titulo}</Link>
      <small>{diaMes(p.fecha)}, {FORMATOS[p.formato].toLowerCase()}</small>
    </th>
  );

  return (
    <>
      <div className="titulo">
        <h1>Marketing</h1>
        <Link href={abrir({ nuevo: "hoy" })} scroll={false} className="boton">Añadir contenido</Link>
      </div>

      <div className="barra">
        <div className="filtros" role="group" aria-label="Red">
          {(Object.keys(REDES) as Red[]).map((x) => (
            <Link key={x} href={ruta(`/marketing/${x}`, { mes: m })} aria-current={x === red ? "true" : undefined}>{REDES[x]}</Link>
          ))}
        </div>
        <PasosMes mes={mes} hoy={hoy} href={(v) => ruta(base, { mes: v })} />
      </div>

      <section aria-label={`Calendario de contenido de ${REDES[red]}`}>
        <RejillaMes
          mes={mes}
          hoy={hoy}
          dias={dias}
          anadir={{ texto: "Añadir contenido", href: (d) => abrir({ nuevo: d }) }}
          vacio={`Nada previsto en ${REDES[red]} este mes. Pulsa un día para añadir la primera pieza.`}
        />
        <ul className="leyenda leyenda-estados">
          {Object.entries(ESTADOS_PUBLICACION).map(([v, t]) => <li key={v} data-estado={v}>{t}</li>)}
        </ul>
      </section>

      <section className="bloque" aria-labelledby="rendimiento">
        <h2 id="rendimiento">Rendimiento en {mesLargo(mes)}</h2>
        <p className="nota">
          {publicadas.length === 0
            ? "Cuando marques una pieza como publicada y apuntes sus resultados, la verás aquí."
            : sinDatos.length > 0
              ? `Faltan los resultados de ${cuenta(sinDatos.length, "pieza publicada", "piezas publicadas")}. ${sinDatos.length === 1 ? "Ábrela" : "Ábrelas"} para apuntarlos.`
              : "Resultados apuntados a mano desde cada red."}
        </p>

        {organicas.length > 0 && (
          <>
            <h3>Publicaciones</h3>
            <table className="apilable">
              <thead><tr><th scope="col">Pieza</th><th scope="col" className="num">Alcance</th><th scope="col" className="num">Interacciones</th><th scope="col" className="num">% de interacción</th><th scope="col" className="num">Clics</th><th scope="col" className="num">Contactos</th></tr></thead>
              <tbody>
                {organicas.map((p) => (
                  <tr key={p.id}>
                    {titulo(p)}
                    <td data-campo="Alcance" className="num">{dato(p.alcance, numero)}</td>
                    <td data-campo="Interacciones" className="num">{dato(p.interacciones, numero)}</td>
                    <td data-campo="% de interacción" className="num" data-mejor={p.id === mejorOrganica || undefined}>{dato(interaccion(p), porcentaje)}{p.id === mejorOrganica && <span className="oculto">, la mejor</span>}</td>
                    <td data-campo="Clics" className="num">{dato(p.clics, numero)}</td>
                    <td data-campo="Contactos" className="num">{dato(p.contactos, numero)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <th scope="row">Total</th>
                  <td data-campo="Alcance" className="num">{dato(suma(organicas, "alcance"), numero)}</td>
                  <td data-campo="Interacciones" className="num">{dato(suma(organicas, "interacciones"), numero)}</td>
                  <td data-campo="% de interacción" className="num">{dato(ratioConjunto(organicas, "interacciones", "alcance"), porcentaje)}</td>
                  <td data-campo="Clics" className="num">{dato(suma(organicas, "clics"), numero)}</td>
                  <td data-campo="Contactos" className="num">{dato(suma(organicas, "contactos"), numero)}</td>
                </tr>
              </tfoot>
            </table>
          </>
        )}

        {anuncios.length > 0 && (
          <>
            <h3>Anuncios</h3>
            <table className="apilable">
              <thead><tr><th scope="col">Anuncio</th><th scope="col" className="num">Inversión</th><th scope="col" className="num">Impresiones</th><th scope="col" className="num">CTR</th><th scope="col" className="num">Coste por clic</th><th scope="col" className="num">Contactos</th><th scope="col" className="num">Coste por contacto</th></tr></thead>
              <tbody>
                {anuncios.map((p) => (
                  <tr key={p.id}>
                    {titulo(p)}
                    <td data-campo="Inversión" className="num">{dato(p.inversion, eurosExactos)}</td>
                    <td data-campo="Impresiones" className="num">{dato(p.impresiones, numero)}</td>
                    <td data-campo="CTR" className="num">{dato(ctr(p), porcentaje)}</td>
                    <td data-campo="Coste por clic" className="num">{dato(costeClic(p), eurosExactos)}</td>
                    <td data-campo="Contactos" className="num">{dato(p.contactos, numero)}</td>
                    <td data-campo="Coste por contacto" className="num" data-mejor={p.id === mejorAnuncio || undefined}>{dato(costeContacto(p), eurosExactos)}{p.id === mejorAnuncio && <span className="oculto">, el mejor</span>}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <th scope="row">Total</th>
                  <td data-campo="Inversión" className="num">{dato(suma(anuncios, "inversion"), euros)}</td>
                  <td data-campo="Impresiones" className="num">{dato(suma(anuncios, "impresiones"), numero)}</td>
                  <td data-campo="CTR" className="num">{dato(ratioConjunto(anuncios, "clics", "impresiones"), porcentaje)}</td>
                  <td data-campo="Coste por clic" className="num">{dato(ratioConjunto(anuncios, "inversion", "clics"), eurosExactos)}</td>
                  <td data-campo="Contactos" className="num">{dato(suma(anuncios, "contactos"), numero)}</td>
                  <td data-campo="Coste por contacto" className="num">{dato(ratioConjunto(anuncios, "inversion", "contactos"), eurosExactos)}</td>
                </tr>
              </tfoot>
            </table>
            <p className="nota">La inversión de aquí mide cada anuncio. El pago a la plataforma se apunta como gasto de Publicidad en Facturación.</p>
          </>
        )}
      </section>

      {(dia || pieza) && (
        <Panel key={pieza?.id ?? dia} titulo={pieza ? "Editar contenido" : `Añadir contenido a ${REDES[red]}`} volver={aqui}>
          <Formulario accion={guardarPublicacion} boton={pieza ? "Guardar cambios" : "Añadir contenido"} borra={pieza && { tabla: "publicaciones", id: pieza.id }}>
            <input type="hidden" name="id" value={pieza?.id ?? ""} />
            <input type="hidden" name="red" value={red} />
            <Entrada nombre="titulo" etiqueta="Título" defaultValue={pieza?.titulo} placeholder="Tres errores al dar un alta" />
            <Opciones nombre="tipo" etiqueta="Tipo" opciones={{ organica: "Publicación", anuncio: "Anuncio" }} valor={pieza?.tipo ?? "organica"} />
            <Opciones nombre="formato" etiqueta="Formato" opciones={Object.fromEntries(FORMATOS_RED[red].map((f) => [f, FORMATOS[f]]))} valor={pieza?.formato ?? FORMATOS_RED[red][0]} />
            <div className="campos">
              <Entrada nombre="fecha" etiqueta="Fecha" type="date" defaultValue={pieza?.fecha ?? (dia && esFecha(dia) ? dia : hoy)} />
              <Entrada nombre="hora" etiqueta="Hora (opcional)" type="time" defaultValue={pieza?.hora} />
            </div>
            <Selector nombre="estado" etiqueta="Estado" opciones={ESTADOS_PUBLICACION} valor={pieza?.estado ?? "idea"} />
            <Opciones nombre="responsable" etiqueta="Quién lo lleva" opciones={ASIGNACIONES} valor={pieza?.responsable ?? usuario.id} />
            <AreaTexto nombre="texto" etiqueta="Texto o guion" rows={6} defaultValue={pieza?.texto} />
            <Entrada nombre="enlace" etiqueta="Enlace a la publicación" type="url" placeholder="https://" defaultValue={pieza?.enlace} />
            <div className="si-publicada grupo">
              <h3>Resultados</h3>
              <div className="si-anuncio">
                <Entrada nombre="inversion" etiqueta="Inversión" sufijo="€" inputMode="decimal" defaultValue={pieza?.inversion == null ? "" : paraCampo(pieza.inversion)} />
              </div>
              <div className="campos">
                <Entrada nombre="impresiones" etiqueta="Impresiones" inputMode="numeric" defaultValue={pieza?.impresiones ?? ""} />
                <Entrada nombre="alcance" etiqueta="Alcance" inputMode="numeric" defaultValue={pieza?.alcance ?? ""} />
                <Entrada nombre="interacciones" etiqueta="Interacciones" inputMode="numeric" defaultValue={pieza?.interacciones ?? ""} />
                <Entrada nombre="clics" etiqueta="Clics" inputMode="numeric" defaultValue={pieza?.clics ?? ""} />
              </div>
              <Entrada nombre="contactos" etiqueta="Contactos conseguidos" inputMode="numeric" ayuda="Demos pedidas o mensajes de posibles clientes." defaultValue={pieza?.contactos ?? ""} />
            </div>
          </Formulario>
        </Panel>
      )}
    </>
  );
}
