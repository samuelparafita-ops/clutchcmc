import { LogOut } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { salir } from "@/acceso/acciones";
import { exigirUsuario } from "@/acceso/sesion";
import { Navegacion } from "@/componentes/navegacion";
import { estadoBase } from "@/datos/bd";

export default async function Marco({ children }: { children: ReactNode }) {
  const usuario = await exigirUsuario();
  return (
    <>
      {estadoBase() === "ejemplo" && (
        <p className="franja-ejemplo">
          <strong>Datos de ejemplo.</strong> Todo es inventado y se borra al reiniciar.
        </p>
      )}
      <div className="marco">
        <header className="lateral">
          <Link href="/facturacion" className="marca" aria-label="Clutch, inicio">
            <Image src="/clutch-simbolo.png" alt="" width={40} height={30} priority />
            <span>Clutch</span>
          </Link>
          <Navegacion />
          <div className="sesion">
            <Link href="/cuenta">{usuario.nombre}</Link>
            <form action={salir}>
              <button type="submit" className="boton-icono" aria-label="Cerrar sesión" title="Cerrar sesión">
                <LogOut size={18} aria-hidden="true" />
              </button>
            </form>
          </div>
        </header>
        <main>{children}</main>
      </div>
    </>
  );
}
