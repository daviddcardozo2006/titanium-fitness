export type UserRole = 'ADMIN' | 'STAFF' | 'SOCIO';

export type SortOrder = 'asc' | 'desc';

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ApiResponse<T> {
  msg: string;
  code: number;
  data: T;
  meta?: PaginationMeta;
}

export interface PaginatedResult<T> {
  data: T[];
  meta: PaginationMeta;
}

export interface ListQueryParams {
  page?: number;
  limit?: number;
  sortBy?: string;
  order?: SortOrder;
  search?: string;
  [key: string]: string | number | boolean | undefined;
}
