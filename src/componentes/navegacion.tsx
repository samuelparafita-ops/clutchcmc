"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AREAS } from "@/config/areas";

export function Navegacion() {
  const ruta = usePathname();
  return (
    <nav aria-label="Áreas del panel">
      {AREAS.map((area) => (
        <Link key={area.ruta} href={area.ruta} aria-current={ruta === area.ruta ? "page" : undefined}>
          {area.nombre}
        </Link>
      ))}
    </nav>
  );
}
