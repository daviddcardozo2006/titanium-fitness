import { ListQueryParams, PaginatedResult } from './common.interface';

export type EstadoCuotaAlIngresar = 'HABILITADO' | 'EN_GRACIA' | 'DENEGADO';
export type MetodoValidacion = 'DNI' | 'QR';
export type Profesor = 'Fer' | 'Lauti' | 'Ale';

export const ESTADOS_CUOTA_INGRESO: EstadoCuotaAlIngresar[] = ['HABILITADO', 'EN_GRACIA', 'DENEGADO'];
export const METODOS_VALIDACION: MetodoValidacion[] = ['DNI', 'QR'];
export const PROFESORES: Profesor[] = ['Fer', 'Lauti', 'Ale'];

/** Interfaz de lectura completa (equivale a los Attributes del modelo Sequelize). */
export interface AsistenciaAttributes {
  id: string;
  socio_id: string;
  socio_nombre: string;
  socio_dni: string;
  fecha_hora_ingreso: string; // ISO 8601 (UTC)
  estado_cuota_al_ingresar: EstadoCuotaAlIngresar;
  metodo_validacion: MetodoValidacion;
  registrado_por: Profesor;
  observacion: string | null;
  created_at: string; // ISO 8601 (UTC)
}

/** Interfaz de creación: id, observación y timestamps son opcionales. */
export interface AsistenciaCreationAttributes
  extends Omit<AsistenciaAttributes, 'id' | 'observacion' | 'created_at'> {
  id?: string;
  observacion?: string | null;
  created_at?: string;
}

/** Campos que se pueden corregir manualmente desde el detalle del registro. */
export type AsistenciaUpdateAttributes = Partial<
  Pick<
    AsistenciaAttributes,
    'estado_cuota_al_ingresar' | 'metodo_validacion' | 'registrado_por' | 'observacion'
  >
>;

/** Payload del POST /asistencias (check-in en el mostrador). */
export interface CheckInInput {
  dni: string;
  metodo_validacion: MetodoValidacion;
  registrado_por: Profesor;
  observacion?: string;
}

export interface IAsistenciasRepository {
  findAll(query?: ListQueryParams): Promise<PaginatedResult<AsistenciaAttributes>>;
  findById(id: string): Promise<AsistenciaAttributes | null>;
  /** Ingresos aceptados (HABILITADO / EN_GRACIA) de un DNI desde una fecha ISO. */
  findAcceptedByDniSince(dni: string, sinceIso: string): Promise<AsistenciaAttributes[]>;
  create(data: AsistenciaCreationAttributes): Promise<AsistenciaAttributes>;
  update(id: string, data: AsistenciaUpdateAttributes): Promise<AsistenciaAttributes | null>;
  remove(id: string): Promise<boolean>;
}

/** Lo mínimo que el check-in necesita saber de un socio para validar su cuota. */
export interface SocioCuotaInfo {
  socio_id: string;
  socio_nombre: string;
  socio_dni: string;
  fecha_vencimiento: string; // YYYY-MM-DD (último día con cuota vigente)
  activo: boolean;
}

/**
 * Puerto hacia los datos de socios/cuotas. Hoy lo cubre un mock propio de asistencias;
 * cuando exista socios.repository se reemplaza por un adaptador sobre ese repositorio.
 */
export interface ICuotaSocioProvider {
  findByDni(dni: string): Promise<SocioCuotaInfo | null>;
}
