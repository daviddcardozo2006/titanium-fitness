import axios, { AxiosError } from 'axios';
import type { ApiError, ApiResponse, ListParams, PaginatedResponse } from '../types/api.types';

/** Instancia única de Axios (Singleton) para toda la aplicación. */
export const httpClient = axios.create({
  // Sin VITE_API_URL las requests irían al servidor de Vite y fallarían con 404.
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3000/api/v1',
  // El plan gratuito de Render tarda hasta ~50 s en despertar.
  timeout: 60_000,
});

let authToken: string | null = null;
let onUnauthorized: (() => void) | null = null;

export const setAuthToken = (token: string | null): void => {
  authToken = token;
};

export const setUnauthorizedHandler = (handler: (() => void) | null): void => {
  onUnauthorized = handler;
};

httpClient.interceptors.request.use((config) => {
  if (authToken) config.headers.Authorization = `Bearer ${authToken}`;
  return config;
});

httpClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<Partial<ApiError>>) => {
    const code = error.response?.status ?? 0;
    const msg =
      error.response?.data?.msg ??
      (code === 0
        ? 'No se pudo conectar con el servidor. Probá de nuevo en unos segundos.'
        : `Error ${code}: respuesta inesperada del servidor`);

    if (code === 401 && authToken) onUnauthorized?.();

    return Promise.reject({ msg, code } satisfies ApiError);
  },
);

/** Saca los filtros vacíos para no mandar ?estado= en la URL. */
const cleanParams = (params: ListParams = {}): ListParams =>
  Object.fromEntries(Object.entries(params).filter(([, value]) => value !== undefined && value !== ''));

export const getPaginated = async <T>(url: string, params?: ListParams): Promise<PaginatedResponse<T>> =>
  (await httpClient.get<PaginatedResponse<T>>(url, { params: cleanParams(params) })).data;

export const getData = async <T>(url: string, params?: ListParams): Promise<ApiResponse<T>> =>
  (await httpClient.get<ApiResponse<T>>(url, { params: cleanParams(params) })).data;

export const postData = async <T>(url: string, body?: unknown): Promise<ApiResponse<T>> =>
  (await httpClient.post<ApiResponse<T>>(url, body)).data;

export const patchData = async <T>(url: string, body: unknown): Promise<ApiResponse<T>> =>
  (await httpClient.patch<ApiResponse<T>>(url, body)).data;

export const deleteData = async <T>(url: string, body?: unknown): Promise<ApiResponse<T>> =>
  (await httpClient.delete<ApiResponse<T>>(url, { data: body })).data;

/** Trae todas las páginas de un listado con los filtros actuales (para exportar reportes). */
export const getAllPages = async <T>(url: string, params: ListParams = {}): Promise<T[]> => {
  const rows: T[] = [];
  for (let page = 1; ; page++) {
    const { data, meta } = await getPaginated<T>(url, { ...params, page, limit: 100 });
    rows.push(...data);
    if (page >= meta.totalPages) return rows;
  }
};
