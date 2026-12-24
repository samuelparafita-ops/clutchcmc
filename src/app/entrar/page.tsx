import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { activar, entrar } from "@/acceso/acciones";
import { usuarioActual } from "@/acceso/sesion";
import { Entrada, Formulario, Opciones } from "@/componentes/formulario";
import { USUARIOS } from "@/config/nombres";
import { estadoBase } from "@/datos/bd";

export const metadata: Metadata = { title: "Entrar" };

export default async function Entrar({ searchParams }: PageProps<"/entrar">) {
  const estado = estadoBase();
  if (await usuarioActual()) redirect("/facturacion");
  const primera = (await searchParams).primera !== undefined;

  return (
    <main className="acceso">
      <Image src="/clutch-simbolo.png" alt="" width={96} height={72} priority />
      {estado === "falta" ? (
        <>
          <h1>Falta la base de datos</h1>
          <p>El panel está desplegado, pero aún no tiene dónde guardar los datos. En Vercel, abre el proyecto, entra en Storage, crea una base Postgres (Neon) y conéctala. Después, vuelve a desplegar.</p>
        </>
      ) : primera ? (
        <>
          <h1>Elige tu contraseña</h1>
          <Formulario key="activar" accion={activar} boton="Crear contraseña y entrar">
            <Opciones nombre="usuario" etiqueta="Quién eres" opciones={USUARIOS} />
            <Entrada nombre="codigo" etiqueta="Código de activación" type="password" ayuda="Es el que está guardado en Vercel como CODIGO_ACTIVACION." />
            <Entrada nombre="nueva" etiqueta="Contraseña nueva" type="password" autoComplete="new-password" ayuda="Al menos 10 caracteres." />
          </Formulario>
          <Link href="/entrar" className="enlace">Ya tengo contraseña</Link>
        </>
      ) : (
        <>
          <h1>Panel Clutch</h1>
          {estado === "ejemplo" && <p>Datos de ejemplo. La contraseña de los dos es <code>clutch-ejemplo</code>.</p>}
          <Formulario key="entrar" accion={entrar} boton="Entrar">
            <Opciones nombre="usuario" etiqueta="Quién eres" opciones={USUARIOS} />
            <Entrada nombre="clave" etiqueta="Contraseña" type="password" autoComplete="current-password" />
          </Formulario>
          <Link href="/entrar?primera" className="enlace">Es mi primera vez</Link>
        </>
      )}
    </main>
  );
}
