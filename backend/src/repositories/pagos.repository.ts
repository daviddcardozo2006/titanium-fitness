import { SocioCuotaInfo } from '../interfaces/asistencias.interface';
import { ListQueryParams, PaginatedResult } from '../interfaces/common.interface';
import {
  IPagosRepository,
  IPlanesPagosPort,
  ISociosPagosPort,
  PagoAttributes,
  PagoCreationAttributes,
  PagoUpdateAttributes,
  PlanPagoInfo,
} from '../interfaces/pagos.interface';
import { IPlanesRepository } from '../interfaces/planes.interface';
import { ISociosRepository } from '../interfaces/socios.interface';
import { pagosMock, planesPagoMock } from '../mocks/pagos.mock';
import { diaArgentina } from '../utils/fechas';
import { processMockQuery, QueryProcessorOptions } from '../utils/queryProcessor';

const QUERY_OPTIONS: QueryProcessorOptions<PagoAttributes> = {
  searchableFields: ['socio_nombre', 'socio_dni', 'numero_comprobante'],
  filterableFields: ['metodo_pago', 'registrado_por', 'turno', 'anulado', 'socio_id', 'plan_id'],
  sortableFields: [
    'fecha_pago',
    'numero_comprobante',
    'socio_nombre',
    'plan_nombre',
    'monto',
    'metodo_pago',
    'registrado_por',
    'turno',
  ],
  defaultSortBy: 'fecha_pago',
  defaultOrder: 'desc',
};

const MAX_PAGE_SIZE = 100;

/**
 * Implementación en memoria. En la entrega final se reemplaza por
 * SequelizePagosRepository (findAndCountAll, findByPk, count, create, update)
 * sin tocar el service, el controller ni el Frontend.
 */
export class PagosRepository implements IPagosRepository {
  private items: PagoAttributes[];

  constructor(initialData: PagoAttributes[] = pagosMock) {
    this.items = initialData.map((item) => ({ ...item }));
  }

  async findAll(query: ListQueryParams = {}): Promise<PaginatedResult<PagoAttributes>> {
    return processMockQuery(this.filtrarPorFecha(query), query, QUERY_OPTIONS);
  }

  async findAllMatching(query: ListQueryParams = {}): Promise<PagoAttributes[]> {
    const items = this.filtrarPorFecha(query);
    const result: PagoAttributes[] = [];

    for (let page = 1; ; page++) {
      const { data, meta } = processMockQuery(items, { ...query, page, limit: MAX_PAGE_SIZE }, QUERY_OPTIONS);
      result.push(...data);
      if (page >= meta.totalPages) break;
    }

    return result;
  }

  async findById(id: string): Promise<PagoAttributes | null> {
    const found = this.items.find((item) => item.id === id);
    return found ? { ...found } : null;
  }

  async countByYear(year: number): Promise<number> {
    return this.items.filter((item) => diaArgentina(new Date(item.fecha_pago)).startsWith(String(year))).length;
  }

  async create(data: PagoCreationAttributes): Promise<PagoAttributes> {
    const maxId = this.items.reduce((max, item) => Math.max(max, Number(item.id) || 0), 0);
    const created: PagoAttributes = {
      ...data,
      id: data.id ?? String(maxId + 1),
      anulado: data.anulado ?? false,
      motivo_anulacion: data.motivo_anulacion ?? null,
      created_at: data.created_at ?? new Date().toISOString(),
    };
    this.items.push(created);
    return { ...created };
  }

  async update(id: string, data: PagoUpdateAttributes): Promise<PagoAttributes | null> {
    const index = this.items.findIndex((item) => item.id === id);
    if (index === -1) return null;
    this.items[index] = { ...this.items[index], ...data };
    return { ...this.items[index] };
  }

  /** Filtro por rango de días (desde / hasta, YYYY-MM-DD) sobre fecha_pago en hora Argentina. */
  private filtrarPorFecha(query: ListQueryParams): PagoAttributes[] {
    const desde = typeof query.desde === 'string' ? query.desde : undefined;
    const hasta = typeof query.hasta === 'string' ? query.hasta : undefined;
    if (!desde && !hasta) return this.items;

    return this.items.filter((item) => {
      const dia = diaArgentina(new Date(item.fecha_pago));
      return (!desde || dia >= desde) && (!hasta || dia <= hasta);
    });
  }
}

/** Adaptador sobre el padrón compartido: lo que cobra pagos se ve en /socios, el dashboard y el check-in. */
export class SociosPagosAdapter implements ISociosPagosPort {
  constructor(private readonly socios: Pick<ISociosRepository, 'findById' | 'actualizarVencimiento'>) {}

  async findById(socioId: string): Promise<SocioCuotaInfo | null> {
    const s = await this.socios.findById(socioId);
    if (!s) return null;

    return {
      socio_id: s.id,
      socio_nombre: `${s.nombre} ${s.apellido}`,
      socio_dni: s.dni,
      fecha_vencimiento: s.fecha_vencimiento,
      activo: s.activo,
    };
  }

  async actualizarVencimiento(socioId: string, fechaVencimiento: string): Promise<void> {
    await this.socios.actualizarVencimiento(socioId, fechaVencimiento);
  }
}

/** Adaptador sobre el catálogo de planes. */
export class PlanesPagosAdapter implements IPlanesPagosPort {
  constructor(private readonly planes: Pick<IPlanesRepository, 'findById'>) {}

  async findById(planId: string): Promise<PlanPagoInfo | null> {
    const p = await this.planes.findById(planId);
    return p ? { plan_id: p.id, nombre: p.nombre, precio: p.precio, duracion_dias: p.duracion_dias } : null;
  }
}

/** Planes fijos para los tests del service. */
export class MockPlanesPagosPort implements IPlanesPagosPort {
  constructor(private readonly planes: PlanPagoInfo[] = planesPagoMock) {}

  async findById(planId: string): Promise<PlanPagoInfo | null> {
    const plan = this.planes.find((p) => p.plan_id === planId);
    return plan ? { ...plan } : null;
  }
}
