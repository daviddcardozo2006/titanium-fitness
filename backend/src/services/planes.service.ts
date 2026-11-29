import { ListQueryParams, PaginatedResult } from '../interfaces/common.interface';
import { IPlanesRepository, PlanAttributes } from '../interfaces/planes.interface';
import { AppError } from '../middlewares/errorHandler';

export class PlanesService {
  constructor(private readonly repository: IPlanesRepository) {}

  async list(query: ListQueryParams = {}): Promise<PaginatedResult<PlanAttributes>> {
    return this.repository.findAll(query);
  }

  async getById(id: string): Promise<PlanAttributes> {
    const plan = await this.repository.findById(id);
    if (!plan) throw new AppError('Plan no encontrado', 404);
    return plan;
  }
}
