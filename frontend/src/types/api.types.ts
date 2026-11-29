export type UserRole = 'ADMIN' | 'STAFF' | 'SOCIO';
export type SortOrder = 'asc' | 'desc';

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

/** Formato unificado de todas las respuestas del backend. */
export interface ApiResponse<T> {
  msg: string;
  code: number;
  data: T;
  meta?: PaginationMeta;
}

export interface PaginatedResponse<T> {
  msg: string;
  code: number;
  data: T[];
  meta: PaginationMeta;
}

/** Error normalizado por httpClient. */
export interface ApiError {
  msg: string;
  code: number;
}

export interface ListParams {
  page?: number;
  limit?: number;
  sortBy?: string;
  order?: SortOrder;
  search?: string;
  [filter: string]: string | number | undefined;
}

export interface AuthUser {
  id: string;
  nombre: string;
  email: string;
  rol: UserRole;
  socio_id: string | null;
  created_at: string;
}

export interface LoginResponse {
  token: string;
  user: AuthUser;
}
