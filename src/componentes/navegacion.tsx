"use client";

import { CalendarDays, ChartNoAxesColumn, LifeBuoy, Megaphone, Scale, Users } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const AREAS = [
  { ruta: "/facturacion", nombre: "Facturación", Icono: ChartNoAxesColumn },
  { ruta: "/clientes", nombre: "Clientes", Icono: Users },
  { ruta: "/marketing", nombre: "Marketing", Icono: Megaphone },
  { ruta: "/calendario", nombre: "Calendario", Icono: CalendarDays },
  { ruta: "/caja", nombre: "Caja", Icono: Scale },
  { ruta: "/soporte", nombre: "Soporte", Icono: LifeBuoy },
];

export function Navegacion() {
  const actual = usePathname();
  return (
    <nav className="areas" aria-label="Secciones">
      {AREAS.map(({ ruta, nombre, Icono }) => (
        <Link key={ruta} href={ruta} aria-current={actual === ruta || actual.startsWith(`${ruta}/`) ? "page" : undefined}>
          <Icono size={20} strokeWidth={1.75} aria-hidden="true" />
          {nombre}
        </Link>
      ))}
    </nav>
  );
}
