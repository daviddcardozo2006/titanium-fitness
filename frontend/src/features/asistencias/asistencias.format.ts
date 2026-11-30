const ZONA = 'America/Argentina/Buenos_Aires';

const fechaHora = new Intl.DateTimeFormat('es-AR', { dateStyle: 'short', timeStyle: 'short', hourCycle: 'h23', timeZone: ZONA });
const hora = new Intl.DateTimeFormat('es-AR', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: ZONA });
/** en-CA da el formato YYYY-MM-DD que usan los filtros desde / hasta. */
const dia = new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone: ZONA });

export const formatFechaHora = (iso: string): string => fechaHora.format(new Date(iso));

export const formatHora = (iso: string): string => hora.format(new Date(iso));

/** Día de hoy en Argentina, 'YYYY-MM-DD'. */
export const hoyArgentina = (): string => dia.format(new Date());

export const ANTI_PASSBACK = 'Anti-Passback';
