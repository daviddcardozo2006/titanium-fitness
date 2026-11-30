export type EstadoIngreso = 'HABILITADO' | 'EN_GRACIA' | 'DENEGADO';
export type MetodoValidacion = 'DNI' | 'QR';
export type Profesor = 'Fer' | 'Lauti' | 'Ale';

/** Registro de ingreso tal como lo devuelve el backend. */
export interface Asistencia {
  id: string;
  socio_id: string;
  socio_nombre: string;
  socio_dni: string;
  fecha_hora_ingreso: string;
  estado_cuota_al_ingresar: EstadoIngreso;
  metodo_validacion: MetodoValidacion;
  registrado_por: Profesor;
  observacion: string | null;
  created_at: string;
}

/** Body del check-in. El profesor sale de la sesión: no se manda. */
export interface CheckInBody {
  dni: string;
  metodo_validacion?: MetodoValidacion;
  observacion?: string;
}

/** Body de la corrección manual (PATCH). */
export interface CorreccionBody {
  estado_cuota_al_ingresar?: EstadoIngreso;
  metodo_validacion?: MetodoValidacion;
  observacion?: string | null;
}

export const ESTADOS_INGRESO: EstadoIngreso[] = ['HABILITADO', 'EN_GRACIA', 'DENEGADO'];
export const METODOS_VALIDACION: MetodoValidacion[] = ['DNI', 'QR'];
export const PROFESORES: Profesor[] = ['Fer', 'Lauti', 'Ale'];

export const ESTADO_INGRESO_LABEL: Record<EstadoIngreso, string> = {
  HABILITADO: 'Habilitado',
  EN_GRACIA: 'En gracia',
  DENEGADO: 'Denegado',
};

export const METODO_LABEL: Record<MetodoValidacion, string> = {
  DNI: 'DNI',
  QR: 'QR',
};
