/** Fecha sin hora, "AAAA-MM-DD". Se puede comparar como texto. */
export type Fecha = string;

export type UsuarioId = "samu" | "fabian";
export type Asignacion = UsuarioId | "ambos";

export type Plan = "basico" | "pro";
export type Periodicidad = "mensual" | "semestral" | "anual";
export type Perfil = "fisio" | "readaptador" | "preparador" | "clinica";
export type Origen = "anuncio_instagram" | "anuncio_linkedin" | "organico" | "recomendacion" | "otro";

export interface Suscripcion {
  id: string;
  plan: Plan;
  periodicidad: Periodicidad;
  /** Lo que paga en cada periodo, en céntimos y sin IVA. */
  importe: number;
  inicio: Fecha;
  /** Primer día sin servicio; null mientras siga activa. */
  fin: Fecha | null;
}

export interface Cliente {
  id: string;
  nombre: string;
  perfil: Perfil;
  contacto: string;
  correo: string;
  telefono: string;
  ciudad: string;
  origen: Origen;
  profesionales: number | null;
  atletas: number | null;
  notas: string;
  cobro_fallido: boolean;
  /** De la más antigua a la más reciente. Un cambio de plan cierra una y abre otra. */
  suscripciones: Suscripcion[];
}

export interface Ingreso {
  id: string;
  fecha: Fecha;
  concepto: string;
  /** Sin IVA. */
  importe: number;
}

export type Categoria = "mantenimiento" | "proveedores" | "subcontratas" | "publicidad" | "otros";
export type Pagador = "empresa" | UsuarioId;
export type Repeticion = "no" | "mensual" | "anual";

export interface Gasto {
  id: string;
  fecha: Fecha;
  concepto: string;
  proveedor: string;
  categoria: Categoria;
  /** Lo pagado, con IVA. */
  total: number;
  iva: number;
  pagado_por: Pagador;
  parte_samu: number;
  repite: Repeticion;
  repite_hasta: Fecha | null;
}

export interface Liquidacion {
  id: string;
  fecha: Fecha;
  /** Quién paga; el otro recibe. */
  de: UsuarioId;
  importe: number;
  nota: string;
}

export type Red = "instagram" | "linkedin";
export type Formato = "reel" | "carrusel" | "imagen" | "historia" | "texto" | "video" | "documento";
export type EstadoPublicacion = "idea" | "preparacion" | "programada" | "publicada";

export interface Publicacion {
  id: string;
  red: Red;
  tipo: "organica" | "anuncio";
  formato: Formato;
  titulo: string;
  texto: string;
  enlace: string;
  fecha: Fecha;
  hora: string;
  estado: EstadoPublicacion;
  responsable: Asignacion;
  inversion: number | null;
  impresiones: number | null;
  alcance: number | null;
  interacciones: number | null;
  clics: number | null;
  contactos: number | null;
}

export interface Tarea {
  id: string;
  titulo: string;
  notas: string;
  tipo: "tarea" | "plazo" | "reunion";
  fecha: Fecha;
  hora: string;
  asignada: Asignacion;
  hecha: boolean;
}

export type EstadoIncidencia = "abierta" | "escalada" | "resuelta";
export type Gravedad = "alta" | "media" | "baja";
export type CategoriaSoporte = "acceso" | "pagos" | "datos" | "error" | "duda" | "sugerencia" | "otra";

export interface Incidencia {
  id: string;
  referencia: string;
  momento: Date;
  abierta: Date;
  resuelta: Date | null;
  estado: EstadoIncidencia;
  resuelta_por: "bot" | UsuarioId | null;
  gravedad: Gravedad;
  categoria: CategoriaSoporte;
  /** Parte de la app donde pasó. */
  apartado: string;
  titulo: string;
  resumen: string;
  solucion: string;
  correo: string;
  dispositivo: string;
  version: string;
  asignada: Asignacion | null;
  notas: string;
}
