import { AlertTriangle, Loader2 } from 'lucide-react';
import type { ApiError } from '../../types/api.types';

export const LoadingState = ({ text = 'Cargando…' }: { text?: string }) => (
  <div className="flex items-center justify-center gap-2 py-16 text-slate-500">
    <Loader2 className="h-5 w-5 animate-spin" /> {text}
  </div>
);

export const ErrorState = ({ error, onRetry }: { error: unknown; onRetry?: () => void }) => (
  <div className="flex flex-col items-center gap-3 rounded-lg border border-red-200 bg-red-50 py-10 text-center text-red-800">
    <AlertTriangle className="h-6 w-6" />
    <p>{(error as ApiError)?.msg ?? 'Ocurrió un error inesperado'}</p>
    {onRetry && (
      <button type="button" className="btn-secondary" onClick={onRetry}>
        Reintentar
      </button>
    )}
  </div>
);
