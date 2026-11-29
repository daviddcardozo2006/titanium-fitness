import { Search, X } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';

export interface FilterOption {
  value: string;
  label: string;
}

export interface FilterDef {
  key: string;
  label: string;
  options: FilterOption[];
}

interface SearchAndFiltersProps {
  search: string;
  onSearchChange: (value: string) => void;
  searchPlaceholder?: string;
  filters?: FilterDef[];
  filterValues?: Record<string, string | number | undefined>;
  onFilterChange?: (key: string, value: string) => void;
  /** Ej: { singular: 'socio encontrado', plural: 'socios encontrados' } */
  total: number;
  counterLabel?: { singular: string; plural: string };
  limit: number;
  onLimitChange: (limit: number) => void;
  /** Botones a la derecha (Nuevo, Exportar). */
  actions?: ReactNode;
}

const PAGE_SIZES = [5, 10, 20];
const DEBOUNCE_MS = 350;

export const SearchAndFilters = ({
  search,
  onSearchChange,
  searchPlaceholder = 'Buscar…',
  filters = [],
  filterValues = {},
  onFilterChange,
  total,
  counterLabel = { singular: 'registro encontrado', plural: 'registros encontrados' },
  limit,
  onLimitChange,
  actions,
}: SearchAndFiltersProps) => {
  const [text, setText] = useState(search);
  const [lastSearch, setLastSearch] = useState(search);

  // Si la búsqueda cambia desde afuera (ej. "Volver" con la URL), se refleja en el input.
  if (search !== lastSearch) {
    setLastSearch(search);
    setText(search);
  }

  useEffect(() => {
    if (text === search) return;
    const timer = setTimeout(() => onSearchChange(text.trim()), DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [text, search, onSearchChange]);

  const clear = () => {
    setText('');
    onSearchChange('');
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
          <div className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={text}
              onChange={(event) => setText(event.target.value)}
              placeholder={searchPlaceholder}
              className="input pl-9 pr-9"
              aria-label="Buscar"
            />
            {text && (
              <button
                type="button"
                onClick={clear}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-700"
                aria-label="Limpiar búsqueda"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {filters.map((filter) => (
            <select
              key={filter.key}
              value={String(filterValues[filter.key] ?? '')}
              onChange={(event) => onFilterChange?.(filter.key, event.target.value)}
              className="input w-full sm:w-auto"
              aria-label={filter.label}
            >
              <option value="">{filter.label}: todos</option>
              {filter.options.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          ))}
        </div>

        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-slate-600">
        <span>
          <strong className="text-slate-900">{total}</strong> {total === 1 ? counterLabel.singular : counterLabel.plural}
        </span>
        <label className="flex items-center gap-2">
          Registros por página
          <select
            value={limit}
            onChange={(event) => onLimitChange(Number(event.target.value))}
            className="input w-auto py-1"
          >
            {PAGE_SIZES.map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
        </label>
      </div>
    </div>
  );
};
