const MS_DIA = 24 * 60 * 60 * 1000;
// Argentina no usa horario de verano: UTC-3 todo el año.
const OFFSET_ARGENTINA_MS = 3 * 60 * 60 * 1000;

/** Día calendario 'YYYY-MM-DD' en hora de Argentina. */
export const diaArgentina = (fecha: Date = new Date()): string =>
  new Date(fecha.getTime() - OFFSET_ARGENTINA_MS).toISOString().slice(0, 10);

/** Días de calendario entre dos fechas 'YYYY-MM-DD' (hasta - desde). */
export const diasEntre = (desde: string, hasta: string): number =>
  Math.round((Date.parse(hasta) - Date.parse(desde)) / MS_DIA);

export const sumarDias = (dia: string, cantidad: number): string => {
  const fecha = new Date(`${dia}T00:00:00Z`);
  fecha.setUTCDate(fecha.getUTCDate() + cantidad);
  return fecha.toISOString().slice(0, 10);
};

/** Para mocks: fecha relativa a hoy, así los estados no quedan desactualizados con el paso de los días. */
export const diasDesdeHoy = (cantidad: number, hoy: Date = new Date()): string =>
  sumarDias(diaArgentina(hoy), cantidad);

export type Turno = 'MAÑANA' | 'TARDE' | 'NOCHE';
export const TURNOS: Turno[] = ['MAÑANA', 'TARDE', 'NOCHE'];

/** Turno del gimnasio según la hora de Argentina: mañana hasta las 13, tarde hasta las 18, después noche. */
export const turnoDelGimnasio = (fecha: Date): Turno => {
  const hora = new Date(fecha.getTime() - OFFSET_ARGENTINA_MS).getUTCHours();
  if (hora < 13) return 'MAÑANA';
  if (hora < 18) return 'TARDE';
  return 'NOCHE';
};
