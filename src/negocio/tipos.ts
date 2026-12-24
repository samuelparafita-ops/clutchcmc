/** Fecha sin hora, "AAAA-MM-DD". Se puede comparar como texto. */
export type Fecha = string;

export type Plan = "basico" | "pro";
export type Periodicidad = "mensual" | "semestral" | "anual";
export type Perfil = "fisio" | "readaptador" | "preparador" | "clinica";

export interface Suscripcion {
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
  /** Un cambio de plan cierra una suscripción y abre otra. */
  suscripciones: Suscripcion[];
  cobroFallido: boolean;
}

interface DemoBase {
  id: string;
  nombre: string;
  perfil: Perfil;
  solicitada: Fecha;
}

export type Demo = DemoBase &
  (
    | { estado: "por_agendar"; fecha: null }
    | { estado: "agendada" | "hecha" | "ganada" | "perdida"; fecha: Fecha }
  );
