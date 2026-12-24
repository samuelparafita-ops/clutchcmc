import type { Metadata } from "next";
import { origen } from "@/datos/origen";
import { fechaCorta, NOMBRE_PERFIL } from "@/negocio/formato";
import type { Demo } from "@/negocio/tipos";

export const metadata: Metadata = { title: "Demos" };

const FASES: { nombre: string; vacia: string; estados: Demo["estado"][] }[] = [
  { nombre: "Sin fecha", vacia: "Todas las demos pedidas tienen fecha.", estados: ["por_agendar"] },
  { nombre: "Con fecha", vacia: "No hay demos en el calendario.", estados: ["agendada"] },
  { nombre: "Hechas, sin respuesta", vacia: "Nadie pendiente de responder.", estados: ["hecha"] },
  { nombre: "Cerradas", vacia: "Aún no se ha cerrado ninguna.", estados: ["ganada", "perdida"] },
];

function detalle(demo: Demo): string {
  switch (demo.estado) {
    case "por_agendar":
      return `Pedida el ${fechaCorta(demo.solicitada)}`;
    case "agendada":
      return `Demo el ${fechaCorta(demo.fecha)}`;
    default:
      return `Hecha el ${fechaCorta(demo.fecha)}`;
  }
}

export default async function Demos() {
  const demos = await origen.demos();
  return (
    <>
      <div className="titulo">
        <h1>Demos</h1>
      </div>
      <div className="fases">
        {FASES.map((fase) => {
          const grupo = demos
            .filter((d) => fase.estados.includes(d.estado))
            .sort((a, b) => (a.fecha ?? a.solicitada).localeCompare(b.fecha ?? b.solicitada));
          return (
            <section key={fase.nombre} className="bloque">
              <h2>
                {fase.nombre} <span className="cuenta">{grupo.length}</span>
              </h2>
              {grupo.length === 0 ? (
                <p className="nota">{fase.vacia}</p>
              ) : (
                <ul>
                  {grupo.map((d) => (
                    <li key={d.id}>
                      <strong>{d.nombre}</strong>
                      <span>{NOMBRE_PERFIL[d.perfil]}</span>
                      <span>{detalle(d)}</span>
                      {(d.estado === "ganada" || d.estado === "perdida") && (
                        <span className="estado" data-tono={d.estado === "ganada" ? "bien" : "neutro"}>
                          {d.estado === "ganada" ? "Ganada" : "Perdida"}
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          );
        })}
      </div>
    </>
  );
}
