import { z } from 'zod';
import { Profesor, SocioCuotaInfo } from './asistencias.interface';
import { ListQueryParams, PaginatedResult } from './common.interface';
import { Turno } from '../utils/fechas';

export type MetodoPago = 'EFECTIVO' | 'TRANSFERENCIA' | 'MERCADO_PAGO';
export const METODOS_PAGO = ['EFECTIVO', 'TRANSFERENCIA', 'MERCADO_PAGO'] as const satisfies readonly MetodoPago[];

/** Interfaz de lectura completa (equivale a los Attributes del modelo Sequelize). */
export interface PagoAttributes {
  id: string;
  numero_comprobante: string; // TF-AAAA-NNNN
  socio_id: string;
  socio_nombre: string;
  socio_dni: string;
  plan_id: string;
  plan_nombre: string;
  monto: number;
  metodo_pago: MetodoPago;
  fecha_pago: string; // ISO 8601 (UTC)
  periodo_desde: string; // YYYY-MM-DD
  periodo_hasta: string; // YYYY-MM-DD, nuevo vencimiento del socio
  registrado_por: Profesor;
  turno: Turno;
  anulado: boolean;
  motivo_anulacion: string | null;
  created_at: string; // ISO 8601 (UTC)
}

/** Interfaz de creación: id, anulación y timestamps son opcionales. */
export interface PagoCreationAttributes
  extends Omit<PagoAttributes, 'id' | 'anulado' | 'motivo_anulacion' | 'created_at'> {
  id?: string;
  anulado?: boolean;
  motivo_anulacion?: string | null;
  created_at?: string;
}

export type PagoUpdateAttributes = Partial<
  Pick<PagoAttributes, 'metodo_pago' | 'monto' | 'anulado' | 'motivo_anulacion'>
>;

/** Payload del POST /pagos. El monto es opcional: por defecto se cobra el precio del plan. */
export const registrarPagoSchema = z.object({
  socio_id: z.string().trim().min(1),
  plan_id: z.string().trim().min(1),
  metodo_pago: z.enum(METODOS_PAGO),
  monto: z.number().positive().optional(),
});
export type RegistrarPagoBody = z.infer<typeof registrarPagoSchema>;

export interface RegistrarPagoInput extends RegistrarPagoBody {
  /** Sale de la sesión, nunca del body. */
  registrado_por: Profesor | undefined;
}

/** Payload del PATCH /pagos/:id (corrección de un cobro no anulado). */
export const actualizarPagoSchema = z.object({
  metodo_pago: z.enum(METODOS_PAGO).optional(),
  monto: z.number().positive().optional(),
});
export type ActualizarPagoInput = z.infer<typeof actualizarPagoSchema>;

export interface ResumenPagos {
  cantidad: number;
  monto_total: number;
  por_metodo: Record<MetodoPago, number>;
}

/**
 * Filtros extra de listado además de search/sortBy/paginado:
 * metodo_pago, registrado_por, turno, anulado, socio_id, plan_id,
 * desde / hasta (YYYY-MM-DD, día de fecha_pago en hora Argentina).
 */
export interface IPagosRepository {
  findAll(query?: ListQueryParams): Promise<PaginatedResult<PagoAttributes>>;
  /** Mismos filtros que findAll, sin paginar (resumen de caja y exportación). */
  findAllMatching(query?: ListQueryParams): Promise<PagoAttributes[]>;
  findById(id: string): Promise<PagoAttributes | null>;
  countByYear(year: number): Promise<number>;
  create(data: PagoCreationAttributes): Promise<PagoAttributes>;
  update(id: string, data: PagoUpdateAttributes): Promise<PagoAttributes | null>;
}

/** Lo que pagos necesita de un plan. */
export interface PlanPagoInfo {
  plan_id: string;
  nombre: string;
  precio: number;
  duracion_dias: number;
}

/**
 * Puertos hacia socios y planes. Hoy los cubren mocks propios de pagos;
 * cuando existan socios.repository y planes.repository se reemplazan por adaptadores.
 */
export interface ISociosPagosPort {
  findById(socioId: string): Promise<SocioCuotaInfo | null>;
  actualizarVencimiento(socioId: string, fechaVencimiento: string): Promise<void>;
}

export interface IPlanesPagosPort {
  findById(planId: string): Promise<PlanPagoInfo | null>;
}
