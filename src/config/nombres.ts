/** Textos que ve la persona para cada valor guardado. El orden es el de los formularios. */
import type {
  Asignacion, Categoria, CategoriaSoporte, EstadoIncidencia, EstadoPublicacion, Formato, Gravedad, Origen, Pagador, Perfil, Red, Repeticion, Tarea, UsuarioId,
} from "@/negocio/tipos";

export const USUARIOS: Record<UsuarioId, string> = { samu: "Samu", fabian: "Fabián" };
export const ASIGNACIONES: Record<Asignacion, string> = { ...USUARIOS, ambos: "Ambos" };
export const PAGADORES: Record<Pagador, string> = { empresa: "Clutch", ...USUARIOS };

export const PERFILES: Record<Perfil, string> = {
  fisio: "Fisioterapeuta",
  readaptador: "Readaptador",
  preparador: "Preparador físico",
  clinica: "Clínica o centro",
};
export const ORIGENES: Record<Origen, string> = {
  anuncio_instagram: "Anuncio de Instagram",
  anuncio_linkedin: "Anuncio de LinkedIn",
  organico: "Redes o web, sin anuncio",
  recomendacion: "Recomendación",
  otro: "Otro",
};
export const CATEGORIAS: Record<Categoria, string> = {
  mantenimiento: "Mantenimiento",
  proveedores: "Proveedores de servicios",
  subcontratas: "Subcontrataciones",
  publicidad: "Publicidad",
  otros: "Otros",
};
export const REPETICIONES: Record<Repeticion, string> = { no: "Una vez", mensual: "Cada mes", anual: "Cada año" };

export const REDES: Record<Red, string> = { instagram: "Instagram", linkedin: "LinkedIn" };
/** Qué dato de cada red se apunta como visitas. */
export const VISITAS_EN: Record<Red, string> = {
  instagram: "En Instagram, «Visualizaciones».",
  linkedin: "En LinkedIn, «Impresiones».",
};
export const FORMATOS: Record<Formato, string> = {
  reel: "Reel",
  carrusel: "Carrusel",
  imagen: "Imagen",
  historia: "Historia",
  texto: "Texto",
  video: "Vídeo",
  documento: "Documento",
};
export const FORMATOS_RED: Record<Red, Formato[]> = {
  instagram: ["reel", "carrusel", "imagen", "historia"],
  linkedin: ["texto", "documento", "imagen", "video"],
};
export const ESTADOS_PUBLICACION: Record<EstadoPublicacion, string> = {
  idea: "Idea",
  preparacion: "En preparación",
  programada: "Programada",
  publicada: "Publicada",
};
export const TIPOS_TAREA: Record<Tarea["tipo"], string> = { tarea: "Tarea", plazo: "Plazo", reunion: "Reunión" };

export const ESTADOS_INCIDENCIA: Record<EstadoIncidencia, string> = {
  abierta: "La lleva el bot",
  escalada: "Os necesita",
  resuelta: "Resuelta",
};
export const GRAVEDADES: Record<Gravedad, string> = { alta: "Alta", media: "Media", baja: "Baja" };
export const CATEGORIAS_SOPORTE: Record<CategoriaSoporte, string> = {
  acceso: "Acceso a la cuenta",
  pagos: "Pagos y plan",
  datos: "Datos e importación",
  error: "Fallo de la app",
  duda: "Duda de uso",
  sugerencia: "Sugerencia",
  otra: "Otra",
};
