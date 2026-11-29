import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { ListParams } from '../types/api.types';

const NUMERIC = new Set(['page', 'limit']);

/**
 * Estado del listado (página, filtros, orden, búsqueda) guardado en la URL:
 * se puede compartir el link y "Volver" mantiene los filtros.
 * Cualquier cambio que no sea de página vuelve a la página 1.
 */
export const useListParams = (defaults: ListParams = {}) => {
  const [searchParams, setSearchParams] = useSearchParams();
  // defaults se define inline en cada página: solo importa su contenido, no la referencia.
  const defaultsKey = JSON.stringify(defaults);

  const params = useMemo<ListParams>(() => {
    const fromUrl: ListParams = {};
    searchParams.forEach((value, key) => {
      fromUrl[key] = NUMERIC.has(key) ? Number(value) : value;
    });
    return { page: 1, limit: 10, ...(JSON.parse(defaultsKey) as ListParams), ...fromUrl };
  }, [searchParams, defaultsKey]);

  const setParams = useCallback(
    (patch: ListParams) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          for (const [key, value] of Object.entries(patch)) {
            if (value === undefined || value === '') next.delete(key);
            else next.set(key, String(value));
          }
          if (!('page' in patch)) next.delete('page');
          return next;
        },
        { replace: true },
      );
    },
    [setSearchParams],
  );

  return [params, setParams] as const;
};
