const currency = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 });
const dateTime = new Intl.DateTimeFormat('es-AR', {
  dateStyle: 'short',
  timeStyle: 'short',
  timeZone: 'America/Argentina/Buenos_Aires',
});

export const formatMonto = (monto: number): string => currency.format(monto);

export const formatFechaHora = (iso: string): string => dateTime.format(new Date(iso));

/** 'YYYY-MM-DD' → 'DD/MM/YYYY' sin pasar por Date (evita corrimientos de zona horaria). */
export const formatDia = (dia: string): string => dia.split('-').reverse().join('/');
