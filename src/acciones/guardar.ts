"use server";

import { revalidatePath } from "next/cache";
import { exigirUsuario } from "@/acceso/sesion";
import {
  ASIGNACIONES, CATEGORIAS, ESTADOS_INCIDENCIA, ESTADOS_PUBLICACION, FORMATOS, ORIGENES, PAGADORES, PERFILES, REDES, REPETICIONES,
  TIPOS_TAREA, USUARIOS,
} from "@/config/nombres";
import { NOMBRE_PERIODICIDAD, NOMBRE_PLAN } from "@/config/tarifas";
import { base, type Ejecutor } from "@/datos/bd";
import { hoyEnMadrid } from "@/negocio/fechas";
import { esId, Lector, type Resultado } from "@/negocio/formularios";
import { seSolapan } from "@/negocio/metricas";
import type { Suscripcion } from "@/negocio/tipos";

const TABLAS = {
  gastos: true, ingresos: true, liquidaciones: true, clientes: true, suscripciones: true, publicaciones: true, tareas: true, incidencias: true,
} as const;
type Tabla = keyof typeof TABLAS;

/** Deshace la transacción cuando la suscripción nueva no cabe. */
class Solapada extends Error {}

const YA_NO_ESTA: Resultado = { aviso: "Ya no existe: puede que tu socio lo haya borrado. Cierra y vuelve a mirar." };

/** Crea o actualiza. Los nombres de columna salen siempre del código, nunca del formulario. */
async function escribir(bd: Ejecutor, tabla: Tabla, id: string | null, campos: Record<string, unknown>): Promise<string | null> {
  const columnas = Object.keys(campos);
  const valores = Object.values(campos);
  const texto = id
    ? `update ${tabla} set ${columnas.map((c, i) => `${c} = $${i + 1}`).join(", ")} where id = $${columnas.length + 1} returning id`
    : `insert into ${tabla} (${columnas.join(", ")}) values (${columnas.map((_, i) => `$${i + 1}`).join(", ")}) returning id`;
  const [fila] = await bd.consulta<{ id: string }>(texto, id ? [...valores, id] : valores);
  return fila?.id ?? null;
}

async function guardar(tabla: Tabla, id: string | null, campos: Record<string, unknown>): Promise<Resultado> {
  if (!(await escribir(await base(), tabla, id, campos))) return YA_NO_ESTA;
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function borrar(tabla: Tabla, id: string): Promise<Resultado> {
  await exigirUsuario();
  if (!Object.hasOwn(TABLAS, tabla) || typeof id !== "string" || !esId(id)) return YA_NO_ESTA;
  await (await base()).consulta(`delete from ${tabla} where id = $1`, [id]);
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function guardarGasto(_: Resultado, datos: FormData): Promise<Resultado> {
  await exigirUsuario();
  const f = new Lector(datos);
  const id = f.id();
  const pagado_por = f.opcion("pagado_por", PAGADORES);
  const repite = f.opcion("repite", REPETICIONES);
  const campos = {
    fecha: f.fechaPasada("fecha", hoyEnMadrid()),
    concepto: f.texto("concepto", { obligatorio: true }),
    proveedor: f.texto("proveedor"),
    categoria: f.opcion("categoria", CATEGORIAS),
    total: f.euros("total"),
    iva: Number(f.opcion("iva", { "0": "", "4": "", "10": "", "21": "" })),
    pagado_por,
    parte_samu: pagado_por === "empresa" ? 50 : f.entero("parte_samu", 100),
    repite,
    repite_hasta: repite === "no" ? null : f.fechaOpcional("repite_hasta"),
  };
  if (campos.repite_hasta && campos.repite_hasta < campos.fecha) f.error("repite_hasta", "Tiene que ser posterior al primer pago.");
  return f.fallos ?? guardar("gastos", id, campos);
}

export async function guardarIngreso(_: Resultado, datos: FormData): Promise<Resultado> {
  await exigirUsuario();
  const f = new Lector(datos);
  const id = f.id();
  const campos = {
    fecha: f.fechaPasada("fecha", hoyEnMadrid()),
    concepto: f.texto("concepto", { obligatorio: true }),
    importe: f.euros("importe"),
  };
  return f.fallos ?? guardar("ingresos", id, campos);
}

export async function guardarLiquidacion(_: Resultado, datos: FormData): Promise<Resultado> {
  await exigirUsuario();
  const f = new Lector(datos);
  const id = f.id();
  const campos = {
    fecha: f.fechaPasada("fecha", hoyEnMadrid()),
    de: f.opcion("de", USUARIOS),
    importe: f.euros("importe"),
    nota: f.texto("nota"),
  };
  return f.fallos ?? guardar("liquidaciones", id, campos);
}

const leerSuscripcion = (f: Lector) => ({
  plan: f.opcion("plan", NOMBRE_PLAN),
  periodicidad: f.opcion("periodicidad", NOMBRE_PERIODICIDAD),
  importe: f.euros("importe", { cero: true }),
  inicio: f.fecha("inicio"),
});

export async function guardarCliente(_: Resultado, datos: FormData): Promise<Resultado> {
  await exigirUsuario();
  const f = new Lector(datos);
  const id = f.id();
  const campos = {
    nombre: f.texto("nombre", { obligatorio: true }),
    perfil: f.opcion("perfil", PERFILES),
    contacto: f.texto("contacto"),
    correo: f.texto("correo", { max: 200 }),
    telefono: f.texto("telefono", { max: 30 }),
    ciudad: f.texto("ciudad"),
    origen: f.opcion("origen", ORIGENES),
    profesionales: f.enteroOpcional("profesionales"),
    atletas: f.enteroOpcional("atletas"),
    notas: f.texto("notas", { max: 2000 }),
    cobro_fallido: f.marcado("cobro_fallido"),
  };
  if (campos.correo && !/^\S+@\S+\.\S+$/.test(campos.correo)) f.error("correo", "Revisa el correo: falta algo.");
  if (id) return f.fallos ?? guardar("clientes", id, campos);

  const suscripcion = leerSuscripcion(f);
  if (f.fallos) return f.fallos;
  await (await base()).transaccion(async (t) => {
    const cliente_id = await escribir(t, "clientes", null, campos);
    await escribir(t, "suscripciones", null, { cliente_id, ...suscripcion });
  });
  revalidatePath("/", "layout");
  return { ok: true };
}

/** Sin id, abre una suscripción nueva y cierra la vigente ese mismo día. Con id, corrige esa. */
export async function guardarSuscripcion(_: Resultado, datos: FormData): Promise<Resultado> {
  await exigirUsuario();
  const f = new Lector(datos);
  const id = f.id();
  const clienteId = f.id("cliente_id");
  const nueva = { ...leerSuscripcion(f), fin: id ? f.fechaOpcional("fin") : null };
  if (nueva.fin && nueva.fin <= nueva.inicio) f.error("fin", "La baja tiene que ser posterior al inicio.");
  if (f.fallos) return f.fallos;
  if (!clienteId) return YA_NO_ESTA;

  const bd = await base();
  const resultado = await bd.transaccion(async (t): Promise<Resultado> => {
    // Bloquea al cliente para que dos cambios a la vez no dejen suscripciones solapadas.
    const [cliente] = await t.consulta("select id from clientes where id = $1 for update", [clienteId]);
    if (!cliente) return YA_NO_ESTA;
    const actuales = await t.consulta<Suscripcion>("select * from suscripciones where cliente_id = $1", [clienteId]);
    if (id && !actuales.some((s) => s.id === id)) return YA_NO_ESTA;
    const otras = actuales.filter((s) => s.id !== id);

    if (!id) {
      const vigente = otras.find((s) => s.inicio < nueva.inicio && (s.fin === null || s.fin > nueva.inicio));
      if (vigente) {
        await t.consulta("update suscripciones set fin = $2 where id = $1", [vigente.id, nueva.inicio]);
        vigente.fin = nueva.inicio;
      }
    }
    if (seSolapan([...otras, nueva])) {
      throw new Solapada();
    }
    await escribir(t, "suscripciones", id, id ? nueva : { cliente_id: clienteId, ...nueva });
    return { ok: true };
  }).catch((e: unknown): Resultado => {
    if (e instanceof Solapada) return { errores: { inicio: "Coincide con otra suscripción de este cliente. Revisa las fechas." } };
    throw e;
  });
  if (resultado.ok) revalidatePath("/", "layout");
  return resultado;
}

export async function guardarPublicacion(_: Resultado, datos: FormData): Promise<Resultado> {
  await exigirUsuario();
  const f = new Lector(datos);
  const id = f.id();
  const tipo = f.opcion("tipo", { organica: "", anuncio: "" });
  const campos = {
    red: f.opcion("red", REDES),
    tipo,
    formato: f.opcion("formato", FORMATOS),
    titulo: f.texto("titulo", { obligatorio: true }),
    texto: f.texto("texto", { max: 5000 }),
    enlace: f.enlace("enlace"),
    fecha: f.fecha("fecha"),
    hora: f.hora("hora"),
    estado: f.opcion("estado", ESTADOS_PUBLICACION),
    responsable: f.opcion("responsable", ASIGNACIONES),
    inversion: tipo === "anuncio" ? f.eurosOpcional("inversion") : null,
    impresiones: f.enteroOpcional("impresiones"),
    alcance: f.enteroOpcional("alcance"),
    interacciones: f.enteroOpcional("interacciones"),
    clics: f.enteroOpcional("clics"),
    contactos: f.enteroOpcional("contactos"),
  };
  return f.fallos ?? guardar("publicaciones", id, campos);
}

export async function guardarTarea(_: Resultado, datos: FormData): Promise<Resultado> {
  await exigirUsuario();
  const f = new Lector(datos);
  const id = f.id();
  const campos = {
    titulo: f.texto("titulo", { obligatorio: true }),
    notas: f.texto("notas", { max: 2000 }),
    tipo: f.opcion("tipo", TIPOS_TAREA),
    fecha: f.fecha("fecha"),
    hora: f.hora("hora"),
    asignada: f.opcion("asignada", ASIGNACIONES),
  };
  return f.fallos ?? guardar("tareas", id, campos);
}

export async function marcarTarea(id: string, hecha: boolean): Promise<Resultado> {
  await exigirUsuario();
  if (typeof id !== "string" || !esId(id)) return YA_NO_ESTA;
  return guardar("tareas", id, { hecha: hecha === true });
}

/** Desde el panel solo se cambia el estado, quién la lleva, la solución y las notas. Lo demás lo cuenta el bot. */
export async function guardarIncidencia(_: Resultado, datos: FormData): Promise<Resultado> {
  const usuario = await exigirUsuario();
  const f = new Lector(datos);
  const id = f.id();
  const estado = f.opcion("estado", ESTADOS_INCIDENCIA);
  const asignada = f.opcion("asignada", { nadie: "", ...ASIGNACIONES });
  const solucion = f.texto("solucion", { max: 1000 });
  const notas = f.texto("notas", { max: 2000 });
  if (f.fallos) return f.fallos;
  if (!id) return YA_NO_ESTA;
  // Editar una ya resuelta no cambia quién la cerró ni cuándo.
  const filas = await (await base()).consulta(
    `update incidencias set estado = $2, asignada = $3, solucion = $4, notas = $5,
       resuelta = case when $2 = 'resuelta' then coalesce(resuelta, now()) end,
       resuelta_por = case when $2 = 'resuelta' then coalesce(resuelta_por, $6) end
     where id = $1 returning id`,
    [id, estado, asignada === "nadie" ? null : asignada, solucion, notas, usuario.id],
  );
  if (filas.length === 0) return YA_NO_ESTA;
  revalidatePath("/", "layout");
  return { ok: true };
}
