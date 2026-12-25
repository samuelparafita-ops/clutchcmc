import "server-only";
import pg from "pg";

export interface Ejecutor {
  consulta<T>(texto: string, valores?: unknown[]): Promise<T[]>;
}
export interface BaseDatos extends Ejecutor {
  transaccion<T>(tarea: (e: Ejecutor) => Promise<T>): Promise<T>;
}

const FECHA_OID = 1082;

/** "ejemplo": datos inventados en memoria, solo fuera de producción o con MODO_EJEMPLO=1. */
export function estadoBase(): "real" | "ejemplo" | "falta" {
  if (process.env.DATABASE_URL) return "real";
  if (process.env.NODE_ENV !== "production" || process.env.MODO_EJEMPLO === "1") return "ejemplo";
  return "falta";
}

function real(): BaseDatos {
  const grupo = new pg.Pool({
    connectionString: process.env.DATABASE_URL,
    max: 5,
    idleTimeoutMillis: 5_000,
    types: {
      // Las fechas viajan como texto "AAAA-MM-DD", sin zona horaria.
      getTypeParser: ((oid: number, formato?: "text") =>
        oid === FECHA_OID ? (v: string) => v : pg.types.getTypeParser(oid, formato)) as typeof pg.types.getTypeParser,
    },
  });
  grupo.on("error", (e) => console.error("Conexión con la base de datos perdida:", e.message));
  return {
    consulta: async <T>(texto: string, valores: unknown[] = []) => (await grupo.query(texto, valores)).rows as T[],
    async transaccion(tarea) {
      const c = await grupo.connect();
      try {
        await c.query("begin");
        const r = await tarea({
          consulta: async <T>(t: string, v: unknown[] = []) => (await c.query(t, v)).rows as T[],
        });
        await c.query("commit");
        return r;
      } catch (error) {
        await c.query("rollback").catch(() => {});
        throw error;
      } finally {
        c.release();
      }
    },
  };
}

async function deEjemplo(): Promise<BaseDatos> {
  const [{ PGlite }, { sembrar }, { readdir, readFile }] = await Promise.all([
    import("@electric-sql/pglite"),
    import("./ejemplo"),
    import("node:fs/promises"),
  ]);
  const lite = new PGlite({ parsers: { [FECHA_OID]: (v: string) => v } });
  for (const nombre of (await readdir("db")).filter((n) => n.endsWith(".sql")).sort()) {
    await lite.exec(await readFile(`db/${nombre}`, "utf8"));
  }
  const bd: BaseDatos = {
    consulta: async <T>(texto: string, valores: unknown[] = []) => (await lite.query<T>(texto, valores)).rows,
    transaccion: (tarea) =>
      lite.transaction((tx) =>
        tarea({ consulta: async <T>(t: string, v: unknown[] = []) => (await tx.query<T>(t, v)).rows }),
      ),
  };
  await sembrar(bd);
  return bd;
}

const memoria = globalThis as typeof globalThis & { clutchBd?: Promise<BaseDatos> };

export function base(): Promise<BaseDatos> {
  const estado = estadoBase();
  if (estado === "falta") throw new Error("Falta DATABASE_URL");
  memoria.clutchBd ??= estado === "real" ? Promise.resolve(real()) : deEjemplo();
  return memoria.clutchBd;
}
