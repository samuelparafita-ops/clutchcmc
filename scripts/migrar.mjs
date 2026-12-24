// Aplica los archivos de db/ que falten, en orden. Se ejecuta solo al desplegar en producción.
import { readdir, readFile } from "node:fs/promises";
import pg from "pg";

const url = process.env.DATABASE_URL;
if (process.env.VERCEL && process.env.VERCEL_ENV !== "production") {
  console.log("Despliegue de prueba: no se toca la base de datos.");
  process.exit(0);
}
if (!url) {
  console.log("Sin DATABASE_URL: no hay base de datos que preparar todavía.");
  process.exit(0);
}

const carpeta = new URL("../db/", import.meta.url);
const cliente = new pg.Client({ connectionString: process.env.DATABASE_URL_UNPOOLED || url });
await cliente.connect();
try {
  await cliente.query("begin");
  // Dos despliegues a la vez esperan su turno.
  await cliente.query("select pg_advisory_xact_lock(727274)");
  await cliente.query("create table if not exists migraciones (nombre text primary key, aplicada timestamptz not null default now())");
  const { rows } = await cliente.query("select nombre from migraciones");
  const hechas = new Set(rows.map((r) => r.nombre));
  for (const nombre of (await readdir(carpeta)).filter((n) => n.endsWith(".sql")).sort()) {
    if (hechas.has(nombre)) continue;
    await cliente.query(await readFile(new URL(nombre, carpeta), "utf8"));
    await cliente.query("insert into migraciones (nombre) values ($1)", [nombre]);
    console.log(`Aplicada ${nombre}`);
  }
  await cliente.query("commit");
  console.log("Base de datos al día.");
} catch (error) {
  await cliente.query("rollback").catch(() => {});
  throw error;
} finally {
  await cliente.end();
}
