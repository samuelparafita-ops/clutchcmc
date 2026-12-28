import { ArrowDown, ArrowUp } from "lucide-react";
import Link from "next/link";
import type { CSSProperties } from "react";
import { Tablero } from "@/componentes/tablero";
import { FORMATOS, FORMATOS_RED, REDES } from "@/config/nombres";
import { sumarDias, sumarMeses } from "@/negocio/fechas";
import { cuenta, euros, eurosExactos, fechaCorta, mesCorto, mesLargo, numero, porcentaje, puntos } from "@/negocio/formato";
import { dentro } from "@/negocio/periodos";
import { conversion, costeContacto, ctr, interaccion, ordenar, ratioConjunto, sinResultados, suma, type Medida } from "@/negocio/rendimiento";
import type { Fecha, Publicacion, Red } from "@/negocio/tipos";

interface Columna {
  nombre: string;
  valor: (p: Publicacion) => number | null;
  total: (lista: Publicacion[]) => number | null;
  formato: (n: number) => string;
}
const medida = (nombre: string, m: Medida, formato = numero): Columna => ({ nombre, valor: (p) => p[m], total: (l) => suma(l, m), formato });

const COLUMNAS = {
  visitas: medida("Visitas", "impresiones"),
  alcance: medida("Alcance", "alcance"),
  interacciones: medida("Interacc.", "interacciones"),
  interaccion: { nombre: "% interacc.", valor: interaccion, total: (l) => ratioConjunto(l, "interacciones", "alcance"), formato: porcentaje },
  clics: medida("Clics", "clics"),
  ctr: { nombre: "CTR", valor: ctr, total: (l) => ratioConjunto(l, "clics", "impresiones"), formato: porcentaje },
  contactos: medida("Contactos", "contactos"),
  conversion: { nombre: "Conversión", valor: conversion, total: (l) => ratioConjunto(l, "contactos", "clics"), formato: porcentaje },
  inversion: medida("Inversión", "inversion", eurosExactos),
  coste: { nombre: "€ / contacto", valor: costeContacto, total: (l) => ratioConjunto(l, "inversion", "contactos"), formato: eurosExactos },
} satisfies Record<string, Columna>;
type Clave = keyof typeof COLUMNAS;
const CLAVES = Object.keys(COLUMNAS) as Clave[];

const PERIODOS = [
  { dias: "30", nombre: "30 días" },
  { dias: undefined, nombre: "90 días" },
  { dias: "365", nombre: "12 meses" },
  { dias: "todo", nombre: "Todo" },
];
const TIPOS = [
  { tipo: undefined, nombre: "Todo" },
  { tipo: "organica", nombre: "Publicaciones" },
  { tipo: "anuncio", nombre: "Anuncios" },
];
const EN_GRAFICO = ["visitas", "clics", "contactos", "conversion"] as const;

const dato = (c: Columna, n: number | null) => (n === null ? "–" : c.formato(n));

export function Historico({ piezas, red, hoy, filtros, enlace }: {
  piezas: Publicacion[]; red: Red; hoy: Fecha; filtros: Record<string, string | undefined>; enlace: (extra?: Record<string, string | undefined>) => string;
}) {
  const periodo = PERIODOS.find((p) => p.dias === filtros.dias) ?? PERIODOS[1]!;
  const tipo = TIPOS.find((t) => t.tipo === filtros.tipo) ?? TIPOS[0]!;
  const publicadas = piezas.filter((p) => p.estado === "publicada" && (!tipo.tipo || p.tipo === tipo.tipo));

  const dias = periodo.dias === "todo" ? null : Number(periodo.dias ?? 90);
  const tramo = { inicio: dias === null ? "0000-01-01" : sumarDias(hoy, 1 - dias), fin: "9999-12-31" };
  const lista = publicadas.filter((p) => dentro(p.fecha, tramo));
  const previas = dias === null ? null : publicadas.filter((p) => dentro(p.fecha, { inicio: sumarDias(tramo.inicio, -dias), fin: sumarDias(tramo.inicio, -1) }));
  const sinDatos = lista.filter(sinResultados).length;

  const cifra = (c: Clave, nombre: string, extra: { diferencia?: (n: number) => string; mejor?: "sube" | "baja"; destacada?: boolean } = {}) => ({
    nombre, valor: COLUMNAS[c].total(lista), antes: previas ? COLUMNAS[c].total(previas) : undefined, formato: COLUMNAS[c].formato, ...extra,
  });

  // Orden: "clics" de mayor a menor, "clics-asc" al revés. Sin nada, de lo más reciente a lo más antiguo.
  const [clave = "", sentido] = (filtros.orden ?? "").split("-");
  const columna = Object.hasOwn(COLUMNAS, clave) ? (clave as Clave) : null;
  const ascendente = sentido === "asc";
  const filas = columna ? ordenar(lista, COLUMNAS[columna].valor, ascendente) : ordenar(lista, (p) => p.fecha, clave === "fecha");
  const cabecera = (id: string, nombre: string, activa: boolean, asc: boolean, siguiente: string | undefined, numerica: boolean) => (
    <th key={id} scope="col" className={numerica ? "num" : undefined} aria-sort={activa ? (asc ? "ascending" : "descending") : undefined}>
      <Link href={enlace({ orden: siguiente })} scroll={false} prefetch={false} className="ordenar">
        {nombre}{activa && (asc ? <ArrowUp size={12} aria-hidden="true" /> : <ArrowDown size={12} aria-hidden="true" />)}
      </Link>
    </th>
  );

  const formatos = FORMATOS_RED[red]
    .map((f) => ({ f, suyas: lista.filter((p) => p.formato === f) }))
    .filter((x) => x.suyas.length > 0)
    .map(({ f, suyas }) => {
      const con = suyas.filter((p) => p.impresiones !== null);
      return { f, suyas, media: con.length ? suma(con, "impresiones")! / con.length : null };
    })
    .sort((a, b) => (b.media ?? -1) - (a.media ?? -1));

  const enGrafico = EN_GRAFICO.find((m) => m === filtros.medida) ?? "visitas";
  const meses = Array.from({ length: 12 }, (_, i) => {
    const mes = sumarMeses(`${hoy.slice(0, 7)}-01`, i - 11);
    return { mes, valor: COLUMNAS[enGrafico].total(publicadas.filter((p) => p.fecha.slice(0, 7) === mes.slice(0, 7))) };
  });
  const tope = Math.max(...meses.map((m) => m.valor ?? 0)) || 1;

  return (
    <>
      <div className="barra">
        <div className="filtros" role="group" aria-label="Periodo">
          {PERIODOS.map((p) => <Link key={p.nombre} href={enlace({ dias: p.dias })} scroll={false} aria-current={p === periodo ? "true" : undefined}>{p.nombre}</Link>)}
        </div>
        <div className="filtros" role="group" aria-label="Tipo de contenido">
          {TIPOS.map((t) => <Link key={t.nombre} href={enlace({ tipo: t.tipo })} scroll={false} aria-current={t === tipo ? "true" : undefined}>{t.nombre}</Link>)}
        </div>
      </div>

      <Tablero
        nombre={`Resultados de ${REDES[red]}`}
        cifras={[
          { nombre: "Piezas publicadas", valor: lista.length, antes: previas?.length, formato: numero, diferencia: numero },
          cifra("visitas", "Visitas", { mejor: "sube" }),
          cifra("clics", "Clics", { mejor: "sube" }),
          cifra("ctr", "CTR", { diferencia: puntos, mejor: "sube" }),
          cifra("contactos", "Contactos", { mejor: "sube" }),
          cifra("conversion", "Conversión", { diferencia: puntos, mejor: "sube", destacada: true }),
          cifra("inversion", "Inversión en anuncios"),
          cifra("coste", "Coste por contacto", { mejor: "baja" }),
        ]}
      />
      <p className="nota">
        CTR: clics entre visitas. Conversión: contactos entre clics.
        {dias !== null && ` «Antes» son los ${dias} días anteriores.`}
        {sinDatos > 0 && ` Faltan los resultados de ${cuenta(sinDatos, "pieza", "piezas")}, que no cuentan en las medias.`}
      </p>

      <div className="columnas parejas">
        <section className="bloque" aria-labelledby="evolucion">
          <div className="bloque-cabecera">
            <h2 id="evolucion">{COLUMNAS[enGrafico].nombre}, 12 meses</h2>
            <div className="filtros" role="group" aria-label="Qué se ve en el gráfico">
              {EN_GRAFICO.map((m) => <Link key={m} href={enlace({ medida: m === "visitas" ? undefined : m })} scroll={false} aria-current={m === enGrafico ? "true" : undefined}>{COLUMNAS[m].nombre}</Link>)}
            </div>
          </div>
          <ol className="columnas-mes">
            {meses.map(({ mes, valor }) => (
              <li key={mes} data-actual={mes.slice(0, 7) === hoy.slice(0, 7) || undefined}>
                <span className="oculto">{mesLargo(mes)}: </span>
                <span className="num">{valor === null ? "–" : enGrafico === "conversion" ? porcentaje(valor) : numero(valor)}</span>
                <i style={{ "--alto": `${((valor ?? 0) / tope) * 100}%` } as CSSProperties} />
                <span aria-hidden="true">{mesCorto(mes).slice(0, 3)}</span>
              </li>
            ))}
          </ol>
        </section>

        <section className="bloque" aria-labelledby="formatos">
          <h2 id="formatos">Qué formato rinde mejor</h2>
          {formatos.length === 0 ? <p className="vacio">Sin piezas publicadas en este periodo.</p> : (
            <div className="ancha" role="region" aria-label="Rendimiento por formato" tabIndex={0}><table className="compacta">
              <thead><tr><th scope="col">Formato</th><th scope="col" className="num">Piezas</th><th scope="col" className="num">Visitas / pieza</th><th scope="col" className="num">CTR</th><th scope="col" className="num">Conversión</th></tr></thead>
              <tbody>
                {formatos.map(({ f, suyas, media }) => (
                  <tr key={f}>
                    <th scope="row">{FORMATOS[f]}</th>
                    <td className="num">{numero(suyas.length)}</td>
                    <td className="num">{media === null ? "–" : numero(media)}</td>
                    <td className="num">{dato(COLUMNAS.ctr, COLUMNAS.ctr.total(suyas))}</td>
                    <td className="num">{dato(COLUMNAS.conversion, COLUMNAS.conversion.total(suyas))}</td>
                  </tr>
                ))}
              </tbody>
            </table></div>
          )}
        </section>
      </div>

      <section className="bloque" aria-labelledby="piezas">
        <h2 id="piezas">Pieza a pieza</h2>
        {filas.length === 0 ? (
          <p className="vacio">Cuando marques una pieza como publicada y apuntes sus resultados, la verás aquí.</p>
        ) : (
          <>
            <p className="nota"><span className="solo-ancho">Pulsa una columna para ordenar. </span>Pulsa una pieza para apuntar o corregir sus resultados.</p>
            <div className="ancha" role="region" aria-label="Resultados pieza a pieza" tabIndex={0}>
              <table className="apilable compacta">
                <thead>
                  <tr>
                    {cabecera("fecha", "Fecha", columna === null, clave === "fecha", columna === null && clave !== "fecha" ? "fecha" : undefined, false)}
                    <th scope="col">Pieza</th>
                    {CLAVES.map((k) => cabecera(k, COLUMNAS[k].nombre, k === columna, ascendente, k === columna && !ascendente ? `${k}-asc` : k, true))}
                  </tr>
                </thead>
                <tbody>
                  {filas.map((p) => (
                    <tr key={p.id}>
                      <td data-campo="Fecha" className="fecha">{fechaCorta(p.fecha)}</td>
                      <th scope="row">
                        <Link href={enlace({ pieza: p.id })} scroll={false} prefetch={false} className="enlace-fila">{p.titulo}</Link>
                        <small>{p.tipo === "anuncio" ? "Anuncio, " : ""}{p.tipo === "anuncio" ? FORMATOS[p.formato].toLowerCase() : FORMATOS[p.formato]}</small>
                      </th>
                      {CLAVES.map((k) => <td key={k} data-campo={COLUMNAS[k].nombre} data-orden={k === columna || undefined} className="num">{dato(COLUMNAS[k], COLUMNAS[k].valor(p))}</td>)}
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <th scope="row" colSpan={2}>Total</th>
                    {CLAVES.map((k) => <td key={k} data-campo={COLUMNAS[k].nombre} className="num">{k === "inversion" ? (suma(lista, "inversion") === null ? "–" : euros(suma(lista, "inversion")!)) : dato(COLUMNAS[k], COLUMNAS[k].total(lista))}</td>)}
                  </tr>
                </tfoot>
              </table>
            </div>
            <p className="nota">La inversión de aquí mide cada anuncio. El pago a la plataforma se apunta como gasto de Publicidad en Facturación.</p>
          </>
        )}
      </section>
    </>
  );
}
