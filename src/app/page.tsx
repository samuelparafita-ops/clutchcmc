import Link from "next/link";
import { GraficoIngresos } from "@/componentes/grafico-ingresos";
import { NOMBRE_PERIODICIDAD, NOMBRE_PLAN } from "@/config/tarifas";
import { origen } from "@/datos/origen";
import { avisos, type Aviso } from "@/negocio/avisos";
import { euros, eurosExactos, fechaLarga, mesCorto, mesLargo } from "@/negocio/formato";
import { evolucion, repartoPorTarifa } from "@/negocio/metricas";

const TIPO_AVISO: Record<Aviso["tipo"], { nombre: string; tono: string }> = {
  cobro: { nombre: "Cobro", tono: "alerta" },
  demo: { nombre: "Demo", tono: "precaucion" },
  renovacion: { nombre: "Renovación", tono: "neutro" },
};

/** "+3 desde fin de noviembre" o "Igual que a fin de noviembre". */
function cambio(n: number, valor: string, mes: string): string {
  if (n === 0) return `Igual que a fin de ${mes}`;
  return `${n > 0 ? "+" : "−"}${valor} desde fin de ${mes}`;
}

export default async function Resumen() {
  const hoy = origen.hoy();
  const [clientes, demos] = await Promise.all([origen.clientes(), origen.demos()]);
  const meses = evolucion(clientes, hoy);
  const actual = meses.at(-1)!;
  const anterior = meses.at(-2)!;
  const pendientes = avisos(clientes, demos, hoy);
  const reparto = repartoPorTarifa(clientes, hoy);
  const porAgendar = demos.filter((d) => d.estado === "por_agendar").length;
  const agendadas = demos.filter((d) => d.estado === "agendada").length;
  const sinRespuesta = demos.filter((d) => d.estado === "hecha").length;
  const cambioIngresos = Math.round((actual.ingresos - anterior.ingresos) / 100);
  const cambioClientes = actual.clientes - anterior.clientes;
  const mesPrevio = mesLargo(anterior.dia).split(" ")[0]!;

  return (
    <>
      <div className="titulo">
        <h1>Resumen</h1>
        <p>{fechaLarga(hoy)}</p>
      </div>

      <section className="marcador" aria-label="Marcador">
        <div className="marcador-lado">
          <h2>Clientes activos</h2>
          <p className="marcador-cifra">{actual.clientes}</p>
          <p>{cambio(cambioClientes, String(Math.abs(cambioClientes)), mesPrevio)}</p>
        </div>
        <div className="marcador-centro">
          <h2>Ingresos al mes</h2>
          <p className="marcador-cifra">{euros(actual.ingresos)}</p>
          <p>{cambio(cambioIngresos, euros(Math.abs(cambioIngresos) * 100), mesPrevio)}</p>
        </div>
        <div className="marcador-lado">
          <h2>Demos pendientes</h2>
          <p className="marcador-cifra">{porAgendar + agendadas + sinRespuesta}</p>
          <p>
            {porAgendar} sin fecha, {agendadas} con fecha, {sinRespuesta} por responder
          </p>
        </div>
      </section>

      <div className="columnas">
        <section className="bloque" aria-labelledby="ingresos">
          <h2 id="ingresos">Ingresos recurrentes, últimos 12 meses</h2>
          <p className="nota">
            Euros al mes, sin IVA. Los pagos semestrales y anuales se reparten entre sus meses.
          </p>
          <GraficoIngresos
            barras={meses.map((m) => ({
              mes: mesCorto(m.dia).slice(0, 3),
              mesLargo: mesLargo(m.dia),
              ingresos: m.ingresos,
              etiqueta: euros(m.ingresos),
              clientes: m.clientes,
            }))}
          />
          <details>
            <summary>Ver como tabla</summary>
            <table>
              <thead>
                <tr>
                  <th scope="col">Mes</th>
                  <th scope="col" className="num">Ingresos</th>
                  <th scope="col" className="num">Clientes</th>
                </tr>
              </thead>
              <tbody>
                {meses.toReversed().map((m) => (
                  <tr key={m.dia}>
                    <th scope="row">{mesLargo(m.dia)}</th>
                    <td className="num">{euros(m.ingresos)}</td>
                    <td className="num">{m.clientes}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </details>
        </section>

        <section className="bloque" aria-labelledby="decidir">
          <h2 id="decidir">Por decidir</h2>
          {pendientes.length === 0 ? (
            <p className="nota">Nada pendiente. Aquí verás cobros fallidos, demos paradas y renovaciones próximas.</p>
          ) : (
            <ul className="avisos">
              {pendientes.map((a) => (
                <li key={a.id}>
                  <Link href={a.ruta}>
                    <span className="estado" data-tono={TIPO_AVISO[a.tipo].tono}>
                      {TIPO_AVISO[a.tipo].nombre}
                    </span>
                    <strong>{a.nombre}</strong>
                    <span>{a.detalle}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="bloque" aria-labelledby="reparto">
        <h2 id="reparto">Qué pagan los clientes activos</h2>
        <table>
          <thead>
            <tr>
              <th scope="col">Plan</th>
              <th scope="col">Pago</th>
              <th scope="col" className="num">Clientes</th>
              <th scope="col" className="num">Ingresos al mes</th>
            </tr>
          </thead>
          <tbody>
            {reparto.map((f) => (
              <tr key={`${f.plan}-${f.periodicidad}`} data-vacia={f.clientes === 0 || undefined}>
                <th scope="row">{NOMBRE_PLAN[f.plan]}</th>
                <td>{NOMBRE_PERIODICIDAD[f.periodicidad]}</td>
                <td className="num">{f.clientes}</td>
                <td className="num">{eurosExactos(f.ingresos)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row" colSpan={2}>Total</th>
              <td className="num">{actual.clientes}</td>
              <td className="num">{eurosExactos(actual.ingresos)}</td>
            </tr>
          </tfoot>
        </table>
      </section>
    </>
  );
}
