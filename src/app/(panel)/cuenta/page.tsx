import type { Metadata } from "next";
import { cambiarClave } from "@/acceso/acciones";
import { exigirUsuario } from "@/acceso/sesion";
import { Entrada, Formulario } from "@/componentes/formulario";
import { USUARIOS } from "@/config/nombres";
import { Restablecer } from "./restablecer";

export const metadata: Metadata = { title: "Tu cuenta" };

export default async function Cuenta() {
  const usuario = await exigirUsuario();
  const socio = USUARIOS[usuario.id === "samu" ? "fabian" : "samu"];
  return (
    <>
      <div className="titulo"><h1>Tu cuenta</h1></div>
      <div className="columnas iguales">
        <section className="bloque">
          <h2>Cambiar tu contraseña</h2>
          <p className="nota">Se cierra tu sesión en los demás dispositivos.</p>
          <Formulario accion={cambiarClave} boton="Cambiar contraseña" hecho="Contraseña cambiada.">
            <Entrada nombre="actual" etiqueta="Contraseña actual" type="password" autoComplete="current-password" />
            <Entrada nombre="nueva" etiqueta="Contraseña nueva" type="password" autoComplete="new-password" ayuda="Al menos 10 caracteres." />
          </Formulario>
        </section>
        <section className="bloque">
          <h2>{socio} ha olvidado su contraseña</h2>
          <p className="nota">
            Borra su contraseña y cierra sus sesiones. Para volver a entrar, {socio} tendrá que elegir otra con el
            código de activación guardado en Vercel. Sus datos no cambian.
          </p>
          <Restablecer socio={socio} />
        </section>
      </div>
    </>
  );
}
