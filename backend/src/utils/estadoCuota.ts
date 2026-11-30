import { diasEntre } from './fechas';

export type EstadoSocio = 'ACTIVO' | 'POR_VENCER' | 'MORA_GRACIA' | 'VENCIDO' | 'INACTIVO';
export type ResultadoIngreso = 'HABILITADO' | 'EN_GRACIA' | 'DENEGADO';

export const ESTADOS_SOCIO: EstadoSocio[] = ['ACTIVO', 'POR_VENCER', 'MORA_GRACIA', 'VENCIDO', 'INACTIVO'];

/** POR_VENCER: la cuota vence dentro de 0 a 5 días. */
export const DIAS_AVISO_VENCIMIENTO = 5;
/** MORA_GRACIA: la cuota venció hace 1 a 5 días; todavía puede ingresar. */
export const DIAS_GRACIA = 5;

/**
 * Única regla de estado de cuota del sistema (socios, pagos, asistencias y dashboard).
 * @param fechaVencimiento último día con cuota vigente, 'YYYY-MM-DD'.
 * @param hoy día actual en Argentina, 'YYYY-MM-DD' (ver diaArgentina).
 */
export const calcularEstadoSocio = (
  fechaVencimiento: string,
  hoy: string,
  activo = true,
): EstadoSocio => {
  if (!activo) return 'INACTIVO';

  const diasRestantes = diasEntre(hoy, fechaVencimiento);

  if (diasRestantes > DIAS_AVISO_VENCIMIENTO) return 'ACTIVO';
  if (diasRestantes >= 0) return 'POR_VENCER';
  if (-diasRestantes <= DIAS_GRACIA) return 'MORA_GRACIA';
  return 'VENCIDO';
};

export const resultadoIngresoPorEstado: Record<EstadoSocio, ResultadoIngreso> = {
  ACTIVO: 'HABILITADO',
  POR_VENCER: 'HABILITADO',
  MORA_GRACIA: 'EN_GRACIA',
  VENCIDO: 'DENEGADO',
  INACTIVO: 'DENEGADO',
};
