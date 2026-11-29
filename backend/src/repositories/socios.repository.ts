import { ListQueryParams, PaginatedResult } from '../interfaces/common.interface';
import {
  ISociosRepository,
  SocioAttributes,
  SocioConEstado,
  SocioCreationAttributes,
  SocioUpdateAttributes,
} from '../interfaces/socios.interface';
import { sociosMock } from '../mocks/socios.mock';
import { calcularEstadoSocio } from '../utils/estadoCuota';
import { diaArgentina, diasEntre } from '../utils/fechas';
import { processMockQuery, QueryProcessorOptions } from '../utils/queryProcessor';

const QUERY_OPTIONS: QueryProcessorOptions<SocioConEstado> = {
  searchableFields: ['nombre', 'apellido', 'dni', 'email'],
  filterableFields: ['estado', 'apto_medico_vigente', 'plan_actual'],
  sortableFields: ['apellido', 'nombre', 'dni', 'plan_actual', 'fecha_vencimiento', 'dias_para_vencer', 'estado', 'created_at'],
  defaultSortBy: 'apellido',
  defaultOrder: 'asc',
};

const MAX_PAGE_SIZE = 100;

/**
 * Implementación en memoria. En la entrega final se reemplaza por
 * SequelizeSociosRepository (findAndCountAll, findByPk, findOne, create, update)
 * sin tocar el service, el controller ni el Frontend.
 */
export class SociosRepository implements ISociosRepository {
  private items: SocioAttributes[];

  constructor(
    initialData: SocioAttributes[] = sociosMock,
    private readonly now: () => Date = () => new Date(),
  ) {
    this.items = initialData.map((item) => ({ ...item }));
  }

  async findAll(query: ListQueryParams = {}): Promise<PaginatedResult<SocioConEstado>> {
    return processMockQuery(this.conEstado(), query, QUERY_OPTIONS);
  }

  async findAllMatching(query: ListQueryParams = {}): Promise<SocioConEstado[]> {
    const items = this.conEstado();
    const result: SocioConEstado[] = [];

    for (let page = 1; ; page++) {
      const { data, meta } = processMockQuery(items, { ...query, page, limit: MAX_PAGE_SIZE }, QUERY_OPTIONS);
      result.push(...data);
      if (page >= meta.totalPages) break;
    }

    return result;
  }

  async findById(id: string): Promise<SocioConEstado | null> {
    const found = this.items.find((item) => item.id === id);
    return found ? this.agregarEstado(found) : null;
  }

  async findByDni(dni: string): Promise<SocioConEstado | null> {
    const found = this.items.find((item) => item.dni === dni);
    return found ? this.agregarEstado(found) : null;
  }

  async create(data: SocioCreationAttributes): Promise<SocioConEstado> {
    const maxId = this.items.reduce((max, item) => Math.max(max, Number(item.id) || 0), 0);
    const ahora = this.now().toISOString();
    const created: SocioAttributes = {
      ...data,
      id: data.id ?? String(maxId + 1),
      activo: data.activo ?? true,
      created_at: data.created_at ?? ahora,
      updated_at: data.updated_at ?? ahora,
    };
    this.items.push(created);
    return this.agregarEstado(created);
  }

  /** Como en Sequelize, updated_at se actualiza solo en cada cambio. */
  async update(id: string, data: SocioUpdateAttributes): Promise<SocioConEstado | null> {
    const index = this.items.findIndex((item) => item.id === id);
    if (index === -1) return null;
    this.items[index] = { ...this.items[index], ...data, updated_at: this.now().toISOString() };
    return this.agregarEstado(this.items[index]);
  }

  async softDelete(id: string): Promise<SocioConEstado | null> {
    return this.update(id, { activo: false });
  }

  /** Lo usa el adaptador de pagos (V4): registrar un pago extiende el vencimiento. */
  async actualizarVencimiento(id: string, fechaVencimiento: string): Promise<SocioConEstado | null> {
    return this.update(id, { fecha_vencimiento: fechaVencimiento });
  }

  private conEstado(): SocioConEstado[] {
    return this.items.map((item) => this.agregarEstado(item));
  }

  /** El estado se calcula siempre con la única regla del sistema (utils/estadoCuota). */
  private agregarEstado(socio: SocioAttributes): SocioConEstado {
    const hoy = diaArgentina(this.now());
    return {
      ...socio,
      estado: calcularEstadoSocio(socio.fecha_vencimiento, hoy, socio.activo),
      dias_para_vencer: diasEntre(hoy, socio.fecha_vencimiento),
    };
  }
}

/**
 * Instancia única del padrón: la comparten las rutas de socios y dashboard, y los adaptadores
 * de pagos y check-in en la V4, para que todos vean los mismos datos en memoria.
 */
export const sociosRepository = new SociosRepository();
