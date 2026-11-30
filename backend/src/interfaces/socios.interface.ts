import { z } from 'zod';
import { EstadoSocio } from '../utils/estadoCuota';
import { Profesor } from './asistencias.interface';
import { ListQueryParams, PaginatedResult } from './common.interface';

/** Interfaz de lectura completa (equivale a los Attributes del modelo Sequelize). */
export interface SocioAttributes {
  id: string;
  dni: string; // solo dígitos, 7 u 8
  nombre: string;
  apellido: string;
  email: string | null;
  telefono: string | null;
  apto_medico_vigente: boolean;
  fecha_vencimiento: string; // YYYY-MM-DD, último día con cuota vigente (lo extiende cada pago)
  plan_actual: string; // ID del plan (FK a planes)
  activo: boolean; // false = baja lógica (estado INACTIVO)
  created_by: Profesor; // sale de la sesión, nunca del body
  created_at: string; // ISO 8601 (UTC)
  updated_at: string; // ISO 8601 (UTC)
}

/** Interfaz de creación: id, activo y timestamps son opcionales. */
export interface SocioCreationAttributes
  extends Omit<SocioAttributes, 'id' | 'activo' | 'created_at' | 'updated_at'> {
  id?: string;
  activo?: boolean;
  created_at?: string;
  updated_at?: string;
}

export type SocioUpdateAttributes = Partial<Omit<SocioAttributes, 'id' | 'created_by' | 'created_at'>>;

/**
 * DTO de lectura: el estado de cuota se calcula al leer con calcularEstadoSocio y nunca se guarda
 * (en Sequelize sería un campo VIRTUAL).
 */
export interface SocioConEstado extends SocioAttributes {
  estado: EstadoSocio;
  /** vencimiento - hoy: negativo si la cuota ya venció. */
  dias_para_vencer: number;
}

/** Payload del POST /socios. El vencimiento no se carga a mano: lo define el primer pago. */
export const crearSocioSchema = z.object({
  dni: z.string().trim().min(7).max(12),
  nombre: z.string().trim().min(2).max(40),
  apellido: z.string().trim().min(2).max(40),
  email: z.email().trim().toLowerCase().optional(),
  telefono: z.string().trim().min(6).max(20).optional(),
  apto_medico_vigente: z.boolean().default(false),
  plan_actual: z.string().trim().min(1),
});
export type CrearSocioBody = z.infer<typeof crearSocioSchema>;

export interface CrearSocioInput extends CrearSocioBody {
  /** Sale de la sesión, nunca del body. */
  created_by: Profesor | undefined;
}

/** Payload del PATCH /socios/:id. `activo: true` reactiva a un socio dado de baja. */
export const actualizarSocioSchema = z.object({
  dni: z.string().trim().min(7).max(12).optional(),
  nombre: z.string().trim().min(2).max(40).optional(),
  apellido: z.string().trim().min(2).max(40).optional(),
  email: z.email().trim().toLowerCase().nullable().optional(),
  telefono: z.string().trim().min(6).max(20).nullable().optional(),
  apto_medico_vigente: z.boolean().optional(),
  plan_actual: z.string().trim().min(1).optional(),
  activo: z.boolean().optional(),
});
export type ActualizarSocioInput = z.infer<typeof actualizarSocioSchema>;

/**
 * Filtros extra de listado además de search/sortBy/paginado: estado, apto_medico_vigente, plan_actual.
 * Este repositorio es el que usan los adaptadores de pagos (findById, actualizarVencimiento)
 * y del check-in (findByDni) en la integración V4.
 */
export interface ISociosRepository {
  findAll(query?: ListQueryParams): Promise<PaginatedResult<SocioConEstado>>;
  /** Mismos filtros que findAll, sin paginar (dashboard y exportación). */
  findAllMatching(query?: ListQueryParams): Promise<SocioConEstado[]>;
  findById(id: string): Promise<SocioConEstado | null>;
  findByDni(dni: string): Promise<SocioConEstado | null>;
  create(data: SocioCreationAttributes): Promise<SocioConEstado>;
  update(id: string, data: SocioUpdateAttributes): Promise<SocioConEstado | null>;
  /** Baja lógica: activo = false (estado INACTIVO). No elimina el registro. */
  softDelete(id: string): Promise<SocioConEstado | null>;
  actualizarVencimiento(id: string, fechaVencimiento: string): Promise<SocioConEstado | null>;
}

/** Lo que socios necesita de un plan (lo cubre PlanesRepository). */
export interface IPlanesSociosPort {
  findById(id: string): Promise<{ id: string; activo: boolean } | null>;
}

/** Para el portal: a qué socio está vinculada una cuenta de usuario (lo cubre AuthRepository). */
export interface ICuentasSocioPort {
  socioIdDeUsuario(usuarioId: string): Promise<string | null>;
}
