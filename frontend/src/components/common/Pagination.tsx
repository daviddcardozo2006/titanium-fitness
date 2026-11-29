import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { PaginationMeta } from '../../types/api.types';

interface PaginationProps {
  meta: PaginationMeta;
  onPageChange: (page: number) => void;
}

/** Páginas visibles: primera, última y dos alrededor de la actual, con "…" entre saltos. */
const visiblePages = (page: number, totalPages: number): (number | '…')[] => {
  const pages = new Set([1, totalPages, page - 1, page, page + 1].filter((p) => p >= 1 && p <= totalPages));
  const sorted = [...pages].sort((a, b) => a - b);
  return sorted.flatMap((p, i) => (i > 0 && p - sorted[i - 1] > 1 ? (['…', p] as const) : [p]));
};

export const Pagination = ({ meta, onPageChange }: PaginationProps) => {
  const { total, page, limit, totalPages } = meta;
  if (total === 0) return null;

  const from = (page - 1) * limit + 1;
  const to = Math.min(page * limit, total);

  return (
    <nav className="flex flex-col items-center justify-between gap-3 text-sm sm:flex-row" aria-label="Paginación">
      <p className="text-slate-600">
        Mostrando <strong>{from}</strong>-<strong>{to}</strong> de <strong>{total}</strong> registros
      </p>
      <div className="flex items-center gap-1">
        <button
          type="button"
          className="btn-secondary px-2"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
        >
          <ChevronLeft className="h-4 w-4" /> Anterior
        </button>
        {visiblePages(page, totalPages).map((p, i) =>
          p === '…' ? (
            <span key={`gap-${i}`} className="px-2 text-slate-400">
              …
            </span>
          ) : (
            <button
              key={p}
              type="button"
              onClick={() => onPageChange(p)}
              aria-current={p === page ? 'page' : undefined}
              className={p === page ? 'btn-primary min-w-9 px-2' : 'btn-secondary min-w-9 px-2'}
            >
              {p}
            </button>
          ),
        )}
        <button
          type="button"
          className="btn-secondary px-2"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages}
        >
          Siguiente <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </nav>
  );
};
