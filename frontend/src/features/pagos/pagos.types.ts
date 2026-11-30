export type MetodoPago = 'EFECTIVO' | 'TRANSFERENCIA' | 'MERCADO_PAGO';
export type Profesor = 'Fer' | 'Lauti' | 'Ale';
export type Turno = 'MAÑANA' | 'TARDE' | 'NOCHE';

export interface Pago {
  id: string;
  numero_comprobante: string;
  socio_id: string;
  socio_nombre: string;
  socio_dni: string;
  plan_id: string;
  plan_nombre: string;
  monto: number;
  metodo_pago: MetodoPago;
  fecha_pago: string;
  periodo_desde: string;
  periodo_hasta: string;
  registrado_por: Profesor;
  turno: Turno;
  anulado: boolean;
  motivo_anulacion: string | null;
  created_at: string;
}

export interface ResumenPagos {
  cantidad: number;
  monto_total: number;
  por_metodo: Record<MetodoPago, number>;
}

export interface RegistrarPagoBody {
  socio_id: string;
  plan_id: string;
  metodo_pago: MetodoPago;
  monto?: number;
}

export interface ActualizarPagoBody {
  metodo_pago?: MetodoPago;
  monto?: number;
}

export interface Plan {
  id: string;
  nombre: string;
  precio: number;
  duracion_dias: number;
  activo: boolean;
}

/** Lo mínimo que el formulario de cobro necesita de un socio (GET /socios). */
export interface SocioOption {
  id: string;
  nombre: string;
  apellido?: string;
  dni: string;
  plan_actual?: string;
}

export const METODO_LABEL: Record<MetodoPago, string> = {
  EFECTIVO: 'Efectivo',
  TRANSFERENCIA: 'Transferencia',
  MERCADO_PAGO: 'Mercado Pago',
};

export const TURNO_LABEL: Record<Turno, string> = { MAÑANA: 'Mañana', TARDE: 'Tarde', NOCHE: 'Noche' };

export const PROFESORES: Profesor[] = ['Fer', 'Lauti', 'Ale'];
