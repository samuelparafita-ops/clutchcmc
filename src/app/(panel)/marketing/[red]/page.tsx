import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { exigirUsuario } from "@/acceso/sesion";
import { guardarPublicacion } from "@/acciones/guardar";
import { AreaTexto, Entrada, Formulario, Opciones, Selector } from "@/componentes/formulario";
import { Panel } from "@/componentes/panel";
import { ruta, uno } from "@/componentes/ruta";
import { ASIGNACIONES, ESTADOS_PUBLICACION, FORMATOS, FORMATOS_RED, REDES, VISITAS_EN } from "@/config/nombres";
import * as datos from "@/datos/consultas";
import { hoyEnMadrid } from "@/negocio/fechas";
import { paraCampo } from "@/negocio/formato";
import type { Red } from "@/negocio/tipos";
import { Historico } from "./historico";
import { Lista } from "./lista";

export async function generateMetadata({ params }: PageProps<"/marketing/[red]">): Promise<Metadata> {
  const { red } = await params;
  return { title: `Marketing, ${REDES[red as Red] ?? ""}` };
}

export default async function MarketingRed({ params, searchParams }: PageProps<"/marketing/[red]">) {
  const [{ red: r }, q] = await Promise.all([params, searchParams]);
  if (!Object.hasOwn(REDES, r)) notFound();
  const red = r as Red;
  const [usuario, todas] = await Promise.all([exigirUsuario(), datos.publicaciones(red)]);
  const hoy = hoyEnMadrid();
  const historico = q.ver === "historico";
  const filtros: Record<string, string | undefined> = historico
    ? { ver: "historico", dias: uno(q.dias), tipo: uno(q.tipo), medida: uno(q.medida), orden: uno(q.orden) }
    : { estado: uno(q.estado) };
  const enlace = (extra: Record<string, string | undefined> = {}) => ruta(`/marketing/${red}`, { ...filtros, ...extra });

  const pieza = todas.find((p) => p.id === q.pieza);
  const nuevo = q.nuevo !== undefined;

  return (
    <>
      <div className="titulo">
        <h1>Marketing</h1>
        <div className="filtros" role="group" aria-label="Red">
          {(Object.keys(REDES) as Red[]).map((x) => (
            <Link key={x} href={ruta(`/marketing/${x}`, filtros)} aria-current={x === red ? "true" : undefined}>{REDES[x]}</Link>
          ))}
        </div>
        <div className="filtros" role="group" aria-label="Vista">
          <Link href={`/marketing/${red}`} aria-current={historico ? undefined : "true"}>Contenido</Link>
          <Link href={ruta(`/marketing/${red}`, { ver: "historico" })} aria-current={historico ? "true" : undefined}>Histórico</Link>
        </div>
        <div className="acciones">
          <Link href={enlace({ nuevo: "si" })} scroll={false} className="boton">Añadir contenido</Link>
        </div>
      </div>

      {historico ? <Historico piezas={todas} red={red} hoy={hoy} filtros={filtros} enlace={enlace} /> : <Lista piezas={todas} red={red} hoy={hoy} estado={filtros.estado} enlace={enlace} />}

      {(nuevo || pieza) && (
        <Panel key={pieza?.id ?? "nuevo"} titulo={pieza ? "Editar contenido" : `Añadir contenido a ${REDES[red]}`} volver={enlace()}>
          <Formulario accion={guardarPublicacion} boton={pieza ? "Guardar cambios" : "Añadir contenido"} borra={pieza && { tabla: "publicaciones", id: pieza.id }}>
            <input type="hidden" name="id" value={pieza?.id ?? ""} />
            <input type="hidden" name="red" value={red} />
            <Entrada nombre="titulo" etiqueta="Título" defaultValue={pieza?.titulo} placeholder="Tres errores al dar un alta" />
            <Opciones nombre="tipo" etiqueta="Tipo" opciones={{ organica: "Publicación", anuncio: "Anuncio" }} valor={pieza?.tipo ?? "organica"} />
            <Opciones nombre="formato" etiqueta="Formato" opciones={Object.fromEntries(FORMATOS_RED[red].map((f) => [f, FORMATOS[f]]))} valor={pieza?.formato ?? FORMATOS_RED[red][0]} />
            <div className="campos">
              <Entrada nombre="fecha" etiqueta="Fecha" type="date" defaultValue={pieza?.fecha ?? hoy} />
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
                <Entrada nombre="impresiones" etiqueta="Visitas" inputMode="numeric" ayuda={VISITAS_EN[red]} defaultValue={pieza?.impresiones ?? ""} />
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
