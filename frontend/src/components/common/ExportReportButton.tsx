import { Download, Loader2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import type { ApiError } from '../../types/api.types';
import { EXPORT_STRATEGIES, type ExportColumn, type ExportStrategy } from './exportStrategies';

interface ExportReportButtonProps<T> {
  label?: string;
  title: string;
  filename: string;
  columns: ExportColumn<T>[];
  /** Devuelve todas las filas del listado con los filtros actuales (no solo la página visible). */
  getRows: () => Promise<T[]>;
  strategies?: ExportStrategy[];
}

export function ExportReportButton<T>({
  label = 'Exportar',
  title,
  filename,
  columns,
  getRows,
  strategies = EXPORT_STRATEGIES,
}: ExportReportButtonProps<T>) {
  const [busy, setBusy] = useState<string | null>(null);

  const run = async (strategy: ExportStrategy) => {
    setBusy(strategy.id);
    try {
      const rows = await getRows();
      await strategy.export({ title, filename, columns, rows });
      toast.success(`Reporte ${strategy.label} generado (${rows.length} registros)`);
    } catch (error) {
      toast.error((error as ApiError).msg ?? 'No se pudo generar el reporte');
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="inline-flex items-center gap-1" role="group" aria-label={`${label} ${title}`}>
      <span className="hidden text-sm text-slate-500 sm:inline">{label}:</span>
      {strategies.map((strategy) => (
        <button
          key={strategy.id}
          type="button"
          className="btn-secondary"
          disabled={busy !== null}
          onClick={() => run(strategy)}
        >
          {busy === strategy.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
          {strategy.label}
        </button>
      ))}
    </div>
  );
}
