import type { Metadata, Viewport } from "next";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import "@fontsource-variable/inter/opsz.css";
import "@fontsource-variable/jetbrains-mono/index.css";
import { Navegacion } from "@/componentes/navegacion";
import { origen } from "@/datos/origen";
import "./estilos.css";

export const metadata: Metadata = {
  title: { default: "Resumen · Panel Clutch", template: "%s · Panel Clutch" },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#222222", colorScheme: "dark" };

// Los datos y la fecha de hoy se leen en cada visita, no al compilar.
export const dynamic = "force-dynamic";

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="es">
      <body>
        {origen.esEjemplo && (
          <p className="franja-ejemplo">
            <strong>Datos de ejemplo.</strong> Clientes, ingresos y demos son inventados.
          </p>
        )}
        <header className="cabecera">
          <Link href="/" className="marca">
            <Image src="/clutch-simbolo.png" alt="" width={48} height={36} priority />
            <span>Clutch</span>
          </Link>
          <Navegacion />
        </header>
        <main>{children}</main>
      </body>
    </html>
  );
}
