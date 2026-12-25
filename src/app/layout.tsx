import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@fontsource-variable/inter/opsz.css";
import "@fontsource-variable/jetbrains-mono/index.css";
import "./estilos.css";

export const metadata: Metadata = {
  title: { default: "Panel Clutch", template: "%s · Panel Clutch" },
  robots: { index: false, follow: false },
};
export const viewport: Viewport = { themeColor: "#222222", colorScheme: "dark" };

// Los datos y la fecha de hoy se leen en cada visita, no al compilar.
export const dynamic = "force-dynamic";

export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="es"><body>{children}</body></html>;
}
