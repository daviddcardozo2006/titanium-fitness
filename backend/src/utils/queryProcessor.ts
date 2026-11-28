import { ListQueryParams, PaginatedResult, SortOrder } from '../interfaces/common.interface';

export interface QueryProcessorOptions<T extends object> {
  searchableFields?: (keyof T)[];
  filterableFields?: (keyof T)[];
  sortableFields?: (keyof T)[];
  defaultSortBy?: keyof T;
  defaultOrder?: SortOrder;
}

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 100;

export const parseListQueryParams = (rawQuery: Record<string, unknown>): ListQueryParams => {
  const parsed: ListQueryParams = {};

  for (const [key, rawValue] of Object.entries(rawQuery)) {
    const value = Array.isArray(rawValue) ? rawValue[0] : rawValue;
    if (value === undefined || value === null || value === '') {
      continue;
    }

    if (key === 'page' || key === 'limit') {
      const num = Number(value);
      if (!Number.isNaN(num)) {
        parsed[key] = num;
      }
      continue;
    }

    if (key === 'order') {
      const normalized = String(value).toLowerCase();
      if (normalized === 'asc' || normalized === 'desc') {
        parsed.order = normalized;
      }
      continue;
    }

    parsed[key] = String(value);
  }

  return parsed;
};

const compareValues = (a: unknown, b: unknown, order: SortOrder): number => {
  const direction = order === 'desc' ? -1 : 1;

  if (a === b) return 0;
  if (a === null || a === undefined) return 1 * direction;
  if (b === null || b === undefined) return -1 * direction;

  if (typeof a === 'number' && typeof b === 'number') {
    return (a - b) * direction;
  }

  if (typeof a === 'boolean' && typeof b === 'boolean') {
    return (Number(a) - Number(b)) * direction;
  }

  return String(a).localeCompare(String(b), 'es', { sensitivity: 'base' }) * direction;
};

export const processMockQuery = <T extends object>(
  items: T[],
  query: ListQueryParams = {},
  options: QueryProcessorOptions<T> = {},
): PaginatedResult<T> => {
  const {
    searchableFields = [],
    filterableFields = [],
    sortableFields = [],
    defaultSortBy,
    defaultOrder = 'asc',
  } = options;

  let filtered = [...items];

  const search = typeof query.search === 'string' ? query.search.trim().toLowerCase() : '';
  if (search && searchableFields.length > 0) {
    filtered = filtered.filter((item) => {
      const record = item as Record<string, unknown>;
      return searchableFields.some((field) => {
        const value = record[String(field)];
        return value !== undefined && value !== null && String(value).toLowerCase().includes(search);
      });
    });
  }

  for (const field of filterableFields) {
    const fieldName = String(field);
    const filterValue = query[fieldName];

    if (filterValue === undefined || filterValue === '') {
      continue;
    }

    const expected = String(filterValue).trim().toLowerCase();
    filtered = filtered.filter((item) => {
      const record = item as Record<string, unknown>;
      const actual = record[fieldName];
      if (actual === undefined || actual === null) return false;
      return String(actual).trim().toLowerCase() === expected;
    });
  }

  const requestedSortBy = typeof query.sortBy === 'string' ? query.sortBy : undefined;
  const sortField =
    requestedSortBy &&
    (sortableFields.length === 0 || sortableFields.map(String).includes(requestedSortBy))
      ? requestedSortBy
      : defaultSortBy
        ? String(defaultSortBy)
        : undefined;

  const order: SortOrder =
    query.order === 'desc' || query.order === 'asc' ? query.order : defaultOrder;

  if (sortField) {
    filtered.sort((a, b) => {
      const recordA = a as Record<string, unknown>;
      const recordB = b as Record<string, unknown>;
      return compareValues(recordA[sortField], recordB[sortField], order);
    });
  }

  const total = filtered.length;
  const page = Math.max(DEFAULT_PAGE, Math.floor(Number(query.page) || DEFAULT_PAGE));
  const rawLimit = Math.floor(Number(query.limit) || DEFAULT_LIMIT);
  const limit = Math.min(MAX_LIMIT, Math.max(1, rawLimit));
  const totalPages = total === 0 ? 0 : Math.ceil(total / limit);

  const startIndex = (page - 1) * limit;
  const data = filtered.slice(startIndex, startIndex + limit);

  return {
    data,
    meta: {
      total,
      page,
      limit,
      totalPages,
    },
  };
};
