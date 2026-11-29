import { deleteData, getAllPages, getData, getPaginated, patchData, postData } from '../../api/httpClient';
import type { ListParams } from '../../types/api.types';
import type { ActualizarPagoBody, Pago, Plan, RegistrarPagoBody, ResumenPagos, SocioOption } from './pagos.types';

/** Filtros del listado sin paginado (para el resumen de caja y la exportación). */
const sinPaginado = ({ page, limit, ...filtros }: ListParams): ListParams => {
  void page;
  void limit;
  return filtros;
};

export const pagosApi = {
  list: (params: ListParams) => getPaginated<Pago>('/pagos', params),
  listAll: (params: ListParams) => getAllPages<Pago>('/pagos', sinPaginado(params)),
  resumen: (params: ListParams) => getData<ResumenPagos>('/pagos/resumen', sinPaginado(params)),
  get: (id: string) => getData<Pago>(`/pagos/${id}`),
  registrar: (body: RegistrarPagoBody) => postData<Pago>('/pagos', body),
  actualizar: (id: string, body: ActualizarPagoBody) => patchData<Pago>(`/pagos/${id}`, body),
  anular: (id: string, motivo: string) => deleteData<Pago>(`/pagos/${id}`, { motivo }),
  planes: () => getPaginated<Plan>('/planes', { limit: 50, activo: 'true' }),
  socio: (id: string) => getData<SocioOption>(`/socios/${id}`),
  buscarSocios: (search: string) => getPaginated<SocioOption>('/socios', { search, limit: 8 }),
};
