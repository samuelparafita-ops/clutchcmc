import "server-only";
import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { base, estadoBase } from "@/datos/bd";
import type { UsuarioId } from "@/negocio/tipos";
import { huella } from "./claves";

const GALLETA = "sesion";
const DIAS = 30;

export interface Usuario {
  id: UsuarioId;
  nombre: string;
}

export const usuarioActual = cache(async (): Promise<Usuario | null> => {
  const testigo = (await cookies()).get(GALLETA)?.value;
  if (!testigo || estadoBase() === "falta") return null;
  const [usuario] = await (await base()).consulta<Usuario>(
    `select u.id, u.nombre from sesiones s join usuarios u on u.id = s.usuario_id
     where s.huella = $1 and s.caduca > now()`,
    [huella(testigo)],
  );
  return usuario ?? null;
});

export async function exigirUsuario(): Promise<Usuario> {
  return (await usuarioActual()) ?? redirect("/entrar");
}

export async function abrirSesion(usuario: UsuarioId): Promise<void> {
  const testigo = randomBytes(32).toString("base64url");
  const caduca = new Date(Date.now() + DIAS * 86_400_000);
  const bd = await base();
  await bd.consulta("delete from sesiones where caduca < now()");
  await bd.consulta("insert into sesiones (huella, usuario_id, caduca) values ($1, $2, $3)", [
    huella(testigo), usuario, caduca.toISOString(),
  ]);
  (await cookies()).set(GALLETA, testigo, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: caduca,
  });
}

export async function cerrarSesion(): Promise<void> {
  const galletas = await cookies();
  const testigo = galletas.get(GALLETA)?.value;
  if (testigo) await (await base()).consulta("delete from sesiones where huella = $1", [huella(testigo)]);
  galletas.delete(GALLETA);
}
