export type EstadoSocio = 'ACTIVO' | 'POR_VENCER' | 'MORA_GRACIA' | 'VENCIDO' | 'INACTIVO';

/** Lo que devuelve el backend: el estado se calcula en el servidor, nunca se edita. */
export interface Socio {
  id: string;
  dni: string;
  nombre: string;
  apellido: string;
  email: string | null;
  telefono: string | null;
  apto_medico_vigente: boolean;
  fecha_vencimiento: string;
  plan_actual: string;
  activo: boolean;
  created_by: string;
  created_at: string;
  updated_at: string;
  estado: EstadoSocio;
  dias_para_vencer: number;
}

export interface SocioPayload {
  dni?: string;
  nombre?: string;
  apellido?: string;
  email?: string | null;
  telefono?: string | null;
  apto_medico_vigente?: boolean;
  plan_actual?: string;
  activo?: boolean;
}

export interface Plan {
  id: string;
  nombre: string;
  precio: number;
  duracion_dias: number;
}

export const ESTADO_LABEL: Record<EstadoSocio, string> = {
  ACTIVO: 'Al día',
  POR_VENCER: 'Por vencer',
  MORA_GRACIA: 'En gracia',
  VENCIDO: 'Vencido',
  INACTIVO: 'Dado de baja',
};
