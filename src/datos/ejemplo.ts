/**
 * DATOS INVENTADOS para probar el panel en local. No hay ninguna persona ni empresa real.
 * Este repositorio no debe contener nunca datos reales.
 */
import { cifrarClave } from "@/acceso/claves";
import { TARIFAS } from "@/config/tarifas";
import { hoyEnMadrid, sumarDias } from "@/negocio/fechas";
import type { Asignacion, Categoria, CategoriaSoporte, EstadoIncidencia, Formato, Gravedad, Origen, Pagador, Perfil, Periodicidad, Plan, Red, Tarea } from "@/negocio/tipos";
import type { BaseDatos } from "./bd";

export const CLAVE_EJEMPLO = "clutch-ejemplo";

export async function sembrar(bd: BaseDatos): Promise<void> {
  const hoy = hoyEnMadrid();
  /** Días respecto a hoy: -3 es hace tres días. */
  const d = (dias: number) => sumarDias(hoy, dias);
  const insertar = (tabla: string, fila: Record<string, unknown>) => {
    const c = Object.keys(fila);
    return bd.consulta<{ id: string }>(
      `insert into ${tabla} (${c.join(", ")}) values (${c.map((_, i) => `$${i + 1}`).join(", ")}) returning *`,
      Object.values(fila),
    );
  };

  await bd.consulta("update usuarios set clave = $1", [await cifrarClave(CLAVE_EJEMPLO)]);

  const clientes: [string, Perfil, Plan, Periodicidad, number, Origen, number, number, string, { fin?: number; fallido?: boolean }?][] = [
    ["Clínica Ejemplo Norte", "clinica", "pro", "anual", -353, "recomendacion", 6, 140, "Bilbao"],
    ["Fisio Ejemplo Uno", "fisio", "basico", "mensual", -339, "organico", 1, 24, "Madrid"],
    ["Readaptación Ejemplo", "readaptador", "basico", "mensual", -318, "organico", 1, 12, "Sevilla", { fin: -170 }],
    ["Preparador Ejemplo Uno", "preparador", "pro", "mensual", -297, "anuncio_instagram", 1, 38, "Valencia"],
    ["Fisio Ejemplo Dos", "fisio", "basico", "anual", -276, "recomendacion", 2, 31, "Vigo"],
    ["Centro Ejemplo Sur", "clinica", "pro", "mensual", -255, "anuncio_linkedin", 4, 95, "Málaga"],
    ["Readaptador Ejemplo Dos", "readaptador", "basico", "semestral", -227, "organico", 1, 16, "Zaragoza"],
    ["Fisio Ejemplo Tres", "fisio", "basico", "mensual", -206, "anuncio_instagram", 1, 19, "Murcia", { fallido: true }],
    ["Preparador Ejemplo Dos", "preparador", "pro", "semestral", -176, "organico", 2, 52, "Madrid"],
    ["Clínica Ejemplo Este", "clinica", "pro", "anual", -108, "anuncio_linkedin", 8, 210, "Barcelona"],
    ["Fisio Ejemplo Cuatro", "fisio", "basico", "mensual", -94, "anuncio_instagram", 1, 9, "Gijón"],
    ["Readaptador Ejemplo Tres", "readaptador", "pro", "mensual", -80, "recomendacion", 1, 27, "Granada"],
    ["Fisio Ejemplo Cinco", "fisio", "basico", "mensual", -66, "anuncio_instagram", 1, 7, "Alicante", { fin: -5 }],
    ["Centro Ejemplo Oeste", "clinica", "pro", "mensual", -45, "organico", 3, 74, "Badajoz"],
    ["Preparador Ejemplo Tres", "preparador", "basico", "anual", -31, "organico", 1, 22, "Palma"],
    ["Clínica Ejemplo Centro", "clinica", "pro", "semestral", -21, "anuncio_instagram", 5, 88, "Madrid"],
  ];
  for (const [nombre, perfil, plan, periodicidad, alta, origen, profesionales, atletas, ciudad, extra] of clientes) {
    const [c] = await insertar("clientes", {
      nombre, perfil, origen, profesionales, atletas, ciudad,
      contacto: "Persona de ejemplo", correo: nombre === "Clínica Ejemplo Este" ? "contacto@ejemplo.invalid" : "", telefono: "600 000 000",
      cobro_fallido: extra?.fallido ?? false,
    });
    await insertar("suscripciones", {
      cliente_id: c!.id, plan, periodicidad, importe: TARIFAS[plan][periodicidad],
      inicio: d(alta), fin: extra?.fin === undefined ? null : d(extra.fin),
    });
  }

  const gastos: [string, string, Categoria, number, number, Pagador, number, ("mensual" | "anual")?, number?][] = [
    ["Servidores", "Proveedor Nube", "mantenimiento", 72_60, 21, "empresa", -350, "mensual"],
    ["Dominio y correo", "Proveedor Dominios", "mantenimiento", 96_80, 21, "samu", -300, "anual"],
    ["Correo transaccional", "Proveedor Envíos", "proveedores", 24_20, 21, "empresa", -260, "mensual"],
    ["Gestoría", "Gestoría Ejemplo", "proveedores", 90_75, 21, "empresa", -240, "mensual"],
    ["Campaña de Instagram", "Anuncios", "publicidad", 60_00, 0, "empresa", -110, "mensual"],
    ["Campaña de LinkedIn", "Anuncios", "publicidad", 45_00, 0, "empresa", -13],
    ["Mejoras de la app", "Desarrollo Ejemplo", "subcontratas", 242_00, 21, "empresa", -18],
    ["Diseño de pantallas", "Diseño Ejemplo", "subcontratas", 181_50, 21, "empresa", -70],
    ["Editor de vídeo", "Herramienta Vídeo", "otros", 29_04, 21, "samu", -95, "mensual"],
    ["Comida con cliente", "Restaurante", "otros", 58_30, 10, "fabian", -9],
    ["Tren a Bilbao", "Tren", "otros", 74_80, 10, "fabian", -20, undefined, 50],
    ["Micrófono", "Tienda de audio", "otros", 119_00, 21, "samu", -6, undefined, 50],
    ["Entradas a un congreso", "Congreso", "otros", 150_00, 21, "fabian", -40, undefined, 30],
  ];
  for (const [concepto, proveedor, categoria, total, iva, pagado_por, fecha, repite, parte] of gastos) {
    await insertar("gastos", {
      concepto, proveedor, categoria, total, iva, pagado_por, fecha: d(fecha), repite: repite ?? "no", parte_samu: parte ?? 50,
    });
  }
  await insertar("ingresos", { fecha: d(-12), concepto: "Formación a un club", importe: 180_00 });
  await insertar("liquidaciones", { fecha: d(-30), de: "samu", importe: 20_00, nota: "Bizum" });

  const piezas: [Red, "organica" | "anuncio", Formato, string, number, Asignacion, (number | null)[]?][] = [
    ["instagram", "organica", "reel", "Tres errores al dar un alta", -21, "samu", [4210, 3480, 312, 41, 3]],
    ["instagram", "organica", "carrusel", "Cómo leer una asimetría en el CMJ", -17, "samu", [2980, 2510, 287, 36, 2]],
    ["instagram", "anuncio", "reel", "Tu Excel no te avisa", -14, "samu", [9800, 7120, 264, 188, 9, 60_00]],
    ["instagram", "organica", "reel", "ACWR en 40 segundos", -11, "samu", [6120, 5230, 601, 58, 5]],
    ["instagram", "anuncio", "carrusel", "Pide tu demo", -8, "ambos", [5400, 4010, 92, 61, 2, 35_00]],
    ["instagram", "organica", "historia", "Encuesta: ¿tú cómo lo decides?", -4, "fabian", [820, 760, 94, 0, 0]],
    ["instagram", "organica", "reel", "Cómo montar un informe en un clic", -1, "samu"],
    ["instagram", "organica", "carrusel", "Criterios de vuelta al juego", 2, "fabian"],
    ["instagram", "organica", "reel", "Los últimos cinco minutos", 5, "samu"],
    ["instagram", "organica", "reel", "Vestuario: cómo decidimos qué construir", 9, "ambos"],
    ["linkedin", "organica", "texto", "Lo que aprendimos de 20 fisios", -19, "fabian", [3900, 2850, 171, 49, 4]],
    ["linkedin", "anuncio", "documento", "Guía de readaptación por criterios", -13, "ambos", [4300, 3300, 88, 97, 6, 45_00]],
    ["linkedin", "organica", "documento", "ACWR: matices que casi nadie cuenta", -7, "samu", [5210, 4120, 338, 77, 3]],
    ["linkedin", "organica", "texto", "Por qué no prometemos evitar lesiones", -2, "fabian", [2100, 1640, 143, 12, 1]],
    ["linkedin", "organica", "video", "Demo de 30 segundos: la ficha del atleta", 4, "samu"],
    ["linkedin", "organica", "texto", "¿Cuándo das el alta?", 8, "fabian"],
  ];
  // Un año de piezas antiguas, para que el histórico tenga recorrido.
  const temas = ["Fuerza en pretemporada", "Qué mirar antes del alta", "Wellness en dos minutos", "Lesión de isquios, paso a paso"];
  for (let i = 0; i < 44; i++) {
    const red: Red = i % 3 === 2 ? "linkedin" : "instagram";
    const anuncio = i % 5 === 4;
    const visitas = Math.round((5200 - i * 85) * (0.7 + ((i * 7) % 10) / 14));
    const clics = Math.round(visitas * (anuncio ? 0.019 : 0.01));
    const formato: Formato = red === "linkedin" ? (i % 2 ? "documento" : "texto") : i % 2 ? "carrusel" : "reel";
    piezas.push([red, anuncio ? "anuncio" : "organica", formato, `${temas[i % 4]} (${i + 1})`, -29 - i * 7, i % 2 ? "samu" : "fabian",
      [visitas, Math.round(visitas * 0.8), Math.round(visitas * 0.07), clics, Math.round(clics * 0.06), anuncio ? 40_00 : null]]);
  }
  for (const [red, tipo, formato, titulo, fecha, responsable, n] of piezas) {
    await insertar("publicaciones", {
      red, tipo, formato, titulo, responsable, fecha: d(fecha), hora: "18:30",
      estado: fecha < 0 ? "publicada" : fecha < 3 ? "programada" : fecha < 7 ? "preparacion" : "idea",
      impresiones: n?.[0] ?? null, alcance: n?.[1] ?? null, interacciones: n?.[2] ?? null,
      clics: n?.[3] ?? null, contactos: n?.[4] ?? null, inversion: n?.[5] ?? null,
    });
  }

  const tareas: [string, Tarea["tipo"], number, Asignacion, boolean?, string?][] = [
    ["Enviar facturas a la gestoría", "plazo", -2, "fabian"],
    ["Revisar textos de la web", "tarea", -6, "samu", true],
    ["Llamar al cliente con el cobro fallido", "tarea", 0, "fabian"],
    ["Repaso semanal", "reunion", 1, "ambos", false, "10:00"],
    ["Cerrar la guía de incorporación", "plazo", 4, "samu"],
    ["Preparar demo para una clínica", "tarea", 5, "ambos"],
    ["Renovar el dominio", "plazo", 7, "samu"],
    ["Repaso semanal", "reunion", 8, "ambos", false, "10:00"],
    ["Presentar impuestos del trimestre", "plazo", 27, "ambos"],
  ];
  for (const [titulo, tipo, fecha, asignada, hecha, hora] of tareas) {
    await insertar("tareas", { titulo, tipo, fecha: d(fecha), asignada, hecha: hecha ?? false, hora: hora ?? "" });
  }

  /** Hace tantas horas. */
  const h = (horas: number) => new Date(Date.now() - horas * 3_600_000).toISOString();
  const incidencias: [string, EstadoIncidencia, Gravedad, CategoriaSoporte, string, number, number | null, ("bot" | "samu" | "fabian")?, string?, string?][] = [
    ["El CSV del GPS no se importa", "escalada", "alta", "datos", "GPS", 5, null, undefined, "Al subir el archivo aparece «Formato no reconocido». Lo ha intentado con dos exportaciones distintas.", "El bot propuso guardar el archivo en UTF-8. No funcionó."],
    ["No le llega el correo para cambiar la contraseña", "escalada", "media", "acceso", "Inicio", 26, null, undefined, "Ha pedido el correo tres veces y no aparece en spam."],
    ["Pregunta cómo duplicar una plantilla", "abierta", "baja", "duda", "Plantillas y Protocolos", 0.4, null, undefined, "Quiere reutilizar una sesión en otro grupo."],
    ["Se le ha cobrado dos veces", "resuelta", "alta", "pagos", "", 74, 70, "samu", "Dos cargos el mismo día.", "Era una retención del banco. Se liberó sola."],
    ["No encuentra dónde cambiar los umbrales", "resuelta", "baja", "duda", "Carga y Wellness", 50, 49.95, "bot", "Buscaba los umbrales de aviso.", "Se le indicó la ruta en los ajustes."],
    ["La gráfica sale vacía en la tableta", "resuelta", "media", "error", "Carga y Wellness", 120, 96, "fabian", "Solo pasa en vertical.", "Corregido en la versión 1.4.2."],
    ["Quiere añadir a otro profesional", "resuelta", "baja", "duda", "Mi Clínica", 168, 167.9, "bot", "Tiene un compañero nuevo.", "Se le explicó cómo invitarlo y darle permisos."],
    ["Pide exportar informes en Word", "resuelta", "baja", "sugerencia", "Atletas", 300, 299.8, "bot", "Ahora solo puede en PDF.", "Anotado como sugerencia."],
    ["No recuerda con qué correo se registró", "resuelta", "media", "acceso", "Inicio", 410, 409.9, "bot", "", "Se le ayudó a encontrarlo."],
  ];
  for (const [i, [titulo, estado, gravedad, categoria, apartado, abierta, resuelta, por, resumen, solucion]] of incidencias.entries()) {
    await insertar("incidencias", {
      referencia: `ejemplo-${i + 1}`, titulo, estado, gravedad, categoria, apartado, momento: h(resuelta ?? abierta), abierta: h(abierta),
      resuelta: resuelta === null ? null : h(resuelta), resuelta_por: por ?? null, resumen: resumen ?? "", solucion: solucion ?? "",
      correo: i % 3 === 1 ? "otra-persona@ejemplo.invalid" : "contacto@ejemplo.invalid", dispositivo: "Chrome en Windows", version: "1.4.1",
      asignada: i === 0 ? "fabian" : null,
    });
  }
}
