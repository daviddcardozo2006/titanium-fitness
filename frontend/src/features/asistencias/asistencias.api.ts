import { deleteData, getAllPages, getData, getPaginated, patchData, postData } from '../../api/httpClient';
import type { ListParams } from '../../types/api.types';
import type { Asistencia, CheckInBody, CorreccionBody } from './asistencias.types';

/** Filtros del listado sin paginado (para la exportación). */
const sinPaginado = ({ page, limit, ...filtros }: ListParams): ListParams => {
  void page;
  void limit;
  return filtros;
};

export const asistenciasApi = {
  list: (params: ListParams) => getPaginated<Asistencia>('/asistencias', params),
  listAll: (params: ListParams) => getAllPages<Asistencia>('/asistencias', sinPaginado(params)),
  get: (id: string) => getData<Asistencia>(`/asistencias/${id}`),
  checkIn: (body: CheckInBody) => postData<Asistencia>('/asistencias', body),
  corregir: (id: string, body: CorreccionBody) => patchData<Asistencia>(`/asistencias/${id}`, body),
  eliminar: (id: string) => deleteData<Asistencia>(`/asistencias/${id}`),
};
