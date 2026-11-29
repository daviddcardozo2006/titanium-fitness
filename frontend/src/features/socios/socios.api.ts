import { useQuery } from '@tanstack/react-query';
import { deleteData, getAllPages, getData, getPaginated, patchData, postData } from '../../api/httpClient';
import type { ListParams } from '../../types/api.types';
import type { Plan, Socio, SocioPayload } from './socios.types';

export const sociosApi = {
  list: (params: ListParams) => getPaginated<Socio>('/socios', params),
  all: (params: ListParams) => getAllPages<Socio>('/socios', params),
  get: (id: string) => getData<Socio>(`/socios/${id}`),
  create: (body: SocioPayload) => postData<Socio>('/socios', body),
  update: (id: string, body: SocioPayload) => patchData<Socio>(`/socios/${id}`, body),
  remove: (id: string) => deleteData<Socio>(`/socios/${id}`),
};

/** Los 4 planes vigentes (para selects y para mostrar el nombre del plan). */
export const usePlanes = () =>
  useQuery({
    queryKey: ['planes'],
    queryFn: () => getPaginated<Plan>('/planes', { limit: 20 }),
    staleTime: Infinity,
    select: (response) => response.data,
  });

export const nombreCompleto = (socio: Pick<Socio, 'nombre' | 'apellido'>): string => `${socio.nombre} ${socio.apellido}`;

/** 'YYYY-MM-DD' → 'DD/MM/YYYY' sin pasar por Date (evita el corrimiento de zona horaria). */
export const formatDia = (dia: string): string => dia.slice(0, 10).split('-').reverse().join('/');

export const describirVencimiento = (dias: number): string => {
  if (dias === 0) return 'vence hoy';
  if (dias > 0) return `en ${dias} ${dias === 1 ? 'día' : 'días'}`;
  return `hace ${-dias} ${dias === -1 ? 'día' : 'días'}`;
};
