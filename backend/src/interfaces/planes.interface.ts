import { ListQueryParams, PaginatedResult } from './common.interface';

/** Interfaz de lectura completa (equivale a los Attributes del modelo Sequelize). */
export interface PlanAttributes {
  id: string;
  nombre: string;
  descripcion: string;
  precio: number;
  duracion_dias: number;
  activo: boolean;
  created_at: string;
}

export interface PlanCreationAttributes extends Omit<PlanAttributes, 'id' | 'activo' | 'created_at'> {
  id?: string;
  activo?: boolean;
  created_at?: string;
}

export interface IPlanesRepository {
  findAll(query?: ListQueryParams): Promise<PaginatedResult<PlanAttributes>>;
  findById(id: string): Promise<PlanAttributes | null>;
}
