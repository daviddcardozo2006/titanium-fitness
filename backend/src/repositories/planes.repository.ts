import { ListQueryParams, PaginatedResult } from '../interfaces/common.interface';
import { IPlanesRepository, PlanAttributes } from '../interfaces/planes.interface';
import { planesMock } from '../mocks/planes.mock';
import { processMockQuery } from '../utils/queryProcessor';

/** Implementación en memoria. En la entrega final se reemplaza por SequelizePlanesRepository. */
export class PlanesRepository implements IPlanesRepository {
  private items: PlanAttributes[];

  constructor(initialData: PlanAttributes[] = planesMock) {
    this.items = initialData.map((item) => ({ ...item }));
  }

  async findAll(query: ListQueryParams = {}): Promise<PaginatedResult<PlanAttributes>> {
    return processMockQuery(this.items, query, {
      searchableFields: ['nombre', 'descripcion'],
      filterableFields: ['activo'],
      sortableFields: ['nombre', 'precio', 'duracion_dias'],
      defaultSortBy: 'precio',
      defaultOrder: 'asc',
    });
  }

  async findById(id: string): Promise<PlanAttributes | null> {
    const found = this.items.find((item) => item.id === id);
    return found ? { ...found } : null;
  }
}
