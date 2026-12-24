import { mismoTexto } from "@/acceso/claves";
import { base, estadoBase } from "@/datos/bd";
import { leerAviso } from "@/negocio/soporte";

export const dynamic = "force-dynamic";

const MAX_BYTES = 16 * 1024;
const responder = (estado: number, cuerpo: object) =>
  Response.json(cuerpo, { status: estado, headers: { "Cache-Control": "no-store" } });

/** Lee como mucho MAX_BYTES, diga lo que diga la cabecera Content-Length. */
async function leerCuerpo(peticion: Request): Promise<string | null> {
  if (!peticion.body) return "";
  const partes: Uint8Array[] = [];
  let total = 0;
  for await (const parte of peticion.body as unknown as AsyncIterable<Uint8Array>) {
    total += parte.byteLength;
    if (total > MAX_BYTES) return null;
    partes.push(parte);
  }
  return Buffer.concat(partes).toString("utf8");
}

/** Entrada del bot de soporte. Contrato en docs/bot-soporte.md. No permite leer nada. */
export async function POST(peticion: Request): Promise<Response> {
  const clave = process.env.CLAVE_SOPORTE ?? "";
  if (clave.length < 32 || estadoBase() === "falta") return responder(503, { error: "El registro de incidencias no está configurado." });
  const recibida = /^Bearer (.+)$/.exec(peticion.headers.get("authorization") ?? "")?.[1] ?? "";
  if (!mismoTexto(recibida, clave)) return responder(401, { error: "Clave no válida." });

  const texto = await leerCuerpo(peticion);
  if (texto === null) return responder(413, { error: "Máximo 16 KB." });
  let cuerpo: unknown;
  try {
    cuerpo = JSON.parse(texto);
  } catch {
    return responder(400, { error: "El cuerpo no es JSON válido." });
  }
  const leido = leerAviso(cuerpo);
  if ("errores" in leido) return responder(422, { error: "Hay campos que corregir.", campos: leido.errores });

  const a = leido.aviso;
  // Un aviso repetido o que llega tarde no cambia nada: reintentar es seguro.
  // Si ya la había cerrado alguien, otro «resuelta» del bot no le quita el mérito.
  const filas = await (await base()).consulta<{ id: string }>(
    `insert into incidencias as i
       (referencia, momento, abierta, estado, resuelta, resuelta_por, gravedad, categoria, apartado, titulo, resumen, solucion, correo, dispositivo, version)
     values ($1, $2, $13, $3::text, case when $3::text = 'resuelta' then $2::timestamptz end, case when $3::text = 'resuelta' then 'bot' end,
             $4, $5, $6, $7, $8, $9, $10, $11, $12)
     on conflict (referencia) do update set
       momento = excluded.momento, abierta = least(i.abierta, excluded.abierta), estado = excluded.estado,
       resuelta = case when excluded.estado = 'resuelta' then coalesce(i.resuelta, excluded.resuelta) end,
       resuelta_por = case when excluded.estado = 'resuelta' then coalesce(i.resuelta_por, 'bot') end,
       gravedad = excluded.gravedad, categoria = excluded.categoria, apartado = excluded.apartado, titulo = excluded.titulo,
       resumen = excluded.resumen, solucion = coalesce(nullif(excluded.solucion, ''), i.solucion), correo = excluded.correo,
       dispositivo = excluded.dispositivo, version = excluded.version
     where excluded.momento > i.momento
     returning i.id`,
    [a.referencia, a.momento, a.estado, a.gravedad, a.categoria, a.apartado, a.titulo, a.resumen, a.solucion, a.correo, a.dispositivo, a.version, a.abierta],
  );
  return responder(200, { registrada: filas.length > 0 });
}
