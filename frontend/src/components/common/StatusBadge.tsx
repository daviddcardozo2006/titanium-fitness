type Tone = 'green' | 'yellow' | 'orange' | 'red' | 'gray';

const TONE_BY_STATUS: Record<string, Tone> = {
  ACTIVO: 'green',
  HABILITADO: 'green',
  VIGENTE: 'green',
  POR_VENCER: 'yellow',
  EN_GRACIA: 'orange',
  MORA_GRACIA: 'orange',
  VENCIDO: 'red',
  DENEGADO: 'red',
  INACTIVO: 'gray',
  ANULADO: 'gray',
};

const TONE_CLASSES: Record<Tone, string> = {
  green: 'bg-emerald-100 text-emerald-800 ring-emerald-600/20',
  yellow: 'bg-amber-100 text-amber-800 ring-amber-600/20',
  orange: 'bg-orange-100 text-orange-800 ring-orange-600/20',
  red: 'bg-red-100 text-red-800 ring-red-600/20',
  gray: 'bg-slate-100 text-slate-700 ring-slate-500/20',
};

/** "POR_VENCER" → "Por vencer" */
const toLabel = (status: string): string => {
  const text = status.replace(/_/g, ' ').toLowerCase();
  return text.charAt(0).toUpperCase() + text.slice(1);
};

export const StatusBadge = ({ status, label }: { status: string; label?: string }) => (
  <span
    className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${
      TONE_CLASSES[TONE_BY_STATUS[status] ?? 'gray']
    }`}
  >
    {label ?? toLabel(status)}
  </span>
);
