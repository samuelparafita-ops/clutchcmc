"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { base } from "@/datos/bd";
import type { UsuarioId } from "@/negocio/tipos";
import { Lector, type Resultado } from "@/negocio/formularios";
import { USUARIOS } from "@/config/nombres";
import { cifrarClave, claveCorrecta, mismoTexto } from "./claves";
import { abrirSesion, cerrarSesion, exigirUsuario } from "./sesion";

const VENTANA = "15 minutes";
const MAX_POR_IP = 10;
const MAX_POR_USUARIO = 50;
const DEMASIADOS = "Demasiados intentos. Espera 15 minutos y vuelve a probar.";

/** Apunta el intento antes de comprobar nada, para que varios a la vez también cuenten. */
async function frenar(usuario: UsuarioId): Promise<boolean> {
  const bd = await base();
  const ip = (await headers()).get("x-real-ip") ?? "local";
  await bd.consulta(`delete from intentos where momento < now() - interval '${VENTANA}'`);
  await bd.consulta("insert into intentos (usuario_id, ip) values ($1, $2)", [usuario, ip]);
  const [n] = await bd.consulta<{ de_ip: number; de_usuario: number }>(
    `select (count(*) filter (where ip = $1))::int as de_ip,
            (count(*) filter (where usuario_id = $2))::int as de_usuario from intentos`,
    [ip, usuario],
  );
  return n!.de_ip > MAX_POR_IP || n!.de_usuario > MAX_POR_USUARIO;
}

const olvidarIntentos = async (usuario: UsuarioId) =>
  (await base()).consulta("delete from intentos where usuario_id = $1", [usuario]);

export async function entrar(_: Resultado, datos: FormData): Promise<Resultado> {
  const f = new Lector(datos);
  const usuario = f.opcion("usuario", USUARIOS);
  const clave = f.secreto("clave", 1);
  if (f.fallos) return f.fallos;
  if (await frenar(usuario)) return { aviso: DEMASIADOS };
  const [fila] = await (await base()).consulta<{ clave: string | null }>("select clave from usuarios where id = $1", [usuario]);
  if (!fila?.clave || !(await claveCorrecta(clave, fila.clave))) {
    return { errores: { clave: "La contraseña no es correcta." } };
  }
  await olvidarIntentos(usuario);
  await abrirSesion(usuario);
  redirect("/facturacion");
}

export async function activar(_: Resultado, datos: FormData): Promise<Resultado> {
  const f = new Lector(datos);
  const usuario = f.opcion("usuario", USUARIOS);
  const codigo = f.secreto("codigo", 1);
  const clave = f.secreto("nueva", 10);
  if (f.fallos) return f.fallos;
  const esperado = process.env.CODIGO_ACTIVACION ?? "";
  if (esperado.length < 12) return { aviso: "Falta el código de activación (CODIGO_ACTIVACION) en los ajustes de Vercel." };
  if (await frenar(usuario)) return { aviso: DEMASIADOS };
  if (!mismoTexto(codigo, esperado)) return { errores: { codigo: "El código no es correcto." } };
  const activada = await (await base()).consulta(
    "update usuarios set clave = $2 where id = $1 and clave is null returning id",
    [usuario, await cifrarClave(clave)],
  );
  if (activada.length === 0) return { aviso: "Esta cuenta ya tiene contraseña. Entra con ella." };
  await olvidarIntentos(usuario);
  await abrirSesion(usuario);
  redirect("/facturacion");
}

export async function cambiarClave(_: Resultado, datos: FormData): Promise<Resultado> {
  const usuario = await exigirUsuario();
  const f = new Lector(datos);
  const actual = f.secreto("actual", 1);
  const nueva = f.secreto("nueva", 10);
  if (f.fallos) return f.fallos;
  if (await frenar(usuario.id)) return { aviso: DEMASIADOS };
  const bd = await base();
  const [fila] = await bd.consulta<{ clave: string | null }>("select clave from usuarios where id = $1", [usuario.id]);
  if (!fila?.clave || !(await claveCorrecta(actual, fila.clave))) {
    return { errores: { actual: "La contraseña actual no es correcta." } };
  }
  const cifrada = await cifrarClave(nueva);
  await bd.transaccion(async (t) => {
    await t.consulta("update usuarios set clave = $2 where id = $1", [usuario.id, cifrada]);
    await t.consulta("delete from sesiones where usuario_id = $1", [usuario.id]);
  });
  await olvidarIntentos(usuario.id);
  await abrirSesion(usuario.id);
  return { ok: true };
}

/** Si uno olvida su contraseña, el otro le devuelve al paso de activación. */
export async function restablecerSocio(): Promise<Resultado> {
  const usuario = await exigirUsuario();
  const socio: UsuarioId = usuario.id === "samu" ? "fabian" : "samu";
  await (await base()).transaccion(async (t) => {
    await t.consulta("update usuarios set clave = null where id = $1", [socio]);
    await t.consulta("delete from sesiones where usuario_id = $1", [socio]);
  });
  return { ok: true };
}

export async function salir(): Promise<void> {
  await cerrarSesion();
  redirect("/entrar");
}
