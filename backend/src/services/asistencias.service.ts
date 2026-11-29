import { AppError } from '../middlewares/errorHandler';
import {
  AsistenciaAttributes,
  AsistenciaUpdateAttributes,
  CheckInInput,
  EstadoCuotaAlIngresar,
  ESTADOS_CUOTA_INGRESO,
  IAsistenciasRepository,
  ICuotaSocioProvider,
  METODOS_VALIDACION,
  PROFESORES,
  SocioCuotaInfo,
} from '../interfaces/asistencias.interface';
import { ListQueryParams, PaginatedResult } from '../interfaces/common.interface';

export const ANTI_PASSBACK_MINUTES = 45;
export const GRACE_DAYS = 5;
export const DUE_SOON_DAYS = 5;

const MS_MINUTE = 60 * 1000;
const MS_DAY = 24 * 60 * 60 * 1000;
const ARGENTINA_OFFSET_MS = 3 * 60 * 60 * 1000;
const DNI_REGEX = /^\d{7,8}$/;

interface AccessDecision {
  estado: EstadoCuotaAlIngresar;
  observacion: string | null;
}

/** Día calendario (YYYY-MM-DD) en hora de Argentina (UTC-3). */
const toArgentinaDay = (date: Date): string =>
  new Date(date.getTime() - ARGENTINA_OFFSET_MS).toISOString().slice(0, 10);

/** Cantidad de días de calendario entre dos fechas YYYY-MM-DD (to - from). */
const daysBetween = (fromDay: string, toDay: string): number =>
  Math.round((Date.parse(toDay) - Date.parse(fromDay)) / MS_DAY);

const pluralDias = (n: number): string => `${n} ${n === 1 ? 'día' : 'días'}`;

export class AsistenciasService {
  constructor(
    private readonly repository: IAsistenciasRepository,
    private readonly cuotaProvider: ICuotaSocioProvider,
    private readonly now: () => Date = () => new Date(),
  ) {}

  async list(query: ListQueryParams = {}): Promise<PaginatedResult<AsistenciaAttributes>> {
    return this.repository.findAll(query);
  }

  async getById(id: string): Promise<AsistenciaAttributes> {
    const found = await this.repository.findById(id);
    if (!found) throw new AppError('Registro de asistencia no encontrado', 404);
    return found;
  }

  /**
   * Check-in en el mostrador. Cadena de validaciones (Chain of Responsibility):
   * 1) Existencia del socio -> 2) Anti-Passback -> 3) Estado de la cuota.
   * Los ingresos DENEGADOS también se registran para dejar trazabilidad.
   */
  async checkIn(input: CheckInInput): Promise<AsistenciaAttributes> {
    const dni = this.normalizeDni(input.dni);

    if (!METODOS_VALIDACION.includes(input.metodo_validacion)) {
      throw new AppError('Método de validación inválido (DNI o QR)', 400);
    }
    if (!PROFESORES.includes(input.registrado_por)) {
      throw new AppError('Profesor inválido (Fer, Lauti o Ale)', 400);
    }

    const now = this.now();

    // 1) Existencia
    const socio = await this.cuotaProvider.findByDni(dni);
    if (!socio) throw new AppError('No existe un socio con ese DNI', 404);

    // 2) Anti-Passback  3) Estado de la cuota
    const decision = (await this.checkAntiPassback(dni, now)) ?? this.evaluateCuota(socio, now);

    const nota = input.observacion?.trim();
    const observacion = [decision.observacion, nota].filter(Boolean).join(' | ') || null;

    return this.repository.create({
      socio_id: socio.socio_id,
      socio_nombre: socio.socio_nombre,
      socio_dni: socio.socio_dni,
      fecha_hora_ingreso: now.toISOString(),
      estado_cuota_al_ingresar: decision.estado,
      metodo_validacion: input.metodo_validacion,
      registrado_por: input.registrado_por,
      observacion,
      created_at: now.toISOString(),
    });
  }

  async update(id: string, data: AsistenciaUpdateAttributes): Promise<AsistenciaAttributes> {
    await this.getById(id);

    const patch: AsistenciaUpdateAttributes = {};

    if (data.estado_cuota_al_ingresar !== undefined) {
      if (!ESTADOS_CUOTA_INGRESO.includes(data.estado_cuota_al_ingresar)) {
        throw new AppError('Estado de cuota inválido (HABILITADO, EN_GRACIA o DENEGADO)', 400);
      }
      patch.estado_cuota_al_ingresar = data.estado_cuota_al_ingresar;
    }
    if (data.metodo_validacion !== undefined) {
      if (!METODOS_VALIDACION.includes(data.metodo_validacion)) {
        throw new AppError('Método de validación inválido (DNI o QR)', 400);
      }
      patch.metodo_validacion = data.metodo_validacion;
    }
    if (data.registrado_por !== undefined) {
      if (!PROFESORES.includes(data.registrado_por)) {
        throw new AppError('Profesor inválido (Fer, Lauti o Ale)', 400);
      }
      patch.registrado_por = data.registrado_por;
    }
    if (data.observacion !== undefined) {
      patch.observacion = data.observacion === null ? null : String(data.observacion).trim() || null;
    }

    if (Object.keys(patch).length === 0) {
      throw new AppError('No hay campos válidos para actualizar', 400);
    }

    const updated = await this.repository.update(id, patch);
    if (!updated) throw new AppError('Registro de asistencia no encontrado', 404);
    return updated;
  }

  async remove(id: string): Promise<AsistenciaAttributes> {
    const existing = await this.getById(id);
    const removed = await this.repository.remove(id);
    if (!removed) throw new AppError('Registro de asistencia no encontrado', 404);
    return existing;
  }

  private normalizeDni(raw: unknown): string {
    const dni = String(raw ?? '').replace(/[.\s-]/g, '');
    if (!DNI_REGEX.test(dni)) {
      throw new AppError('DNI inválido: debe tener 7 u 8 dígitos', 400);
    }
    return dni;
  }

  /** Devuelve una decisión DENEGADO si hubo un ingreso aceptado en los últimos 45 minutos. */
  private async checkAntiPassback(dni: string, now: Date): Promise<AccessDecision | null> {
    const since = new Date(now.getTime() - ANTI_PASSBACK_MINUTES * MS_MINUTE).toISOString();
    const recent = await this.repository.findAcceptedByDniSince(dni, since);

    if (recent.length > 0) {
      return { estado: 'DENEGADO', observacion: 'Doble ingreso detectado (Anti-Passback)' };
    }
    return null;
  }

  private evaluateCuota(socio: SocioCuotaInfo, now: Date): AccessDecision {
    if (!socio.activo) {
      return { estado: 'DENEGADO', observacion: 'Socio inactivo' };
    }

    const atraso = daysBetween(socio.fecha_vencimiento, toArgentinaDay(now));

    if (atraso <= 0) {
      const restantes = -atraso;
      return {
        estado: 'HABILITADO',
        observacion: restantes <= DUE_SOON_DAYS ? this.avisoPorVencer(restantes) : null,
      };
    }

    if (atraso <= GRACE_DAYS) {
      return {
        estado: 'EN_GRACIA',
        observacion: `Cuota vencida hace ${pluralDias(atraso)}: recordar pago`,
      };
    }

    return { estado: 'DENEGADO', observacion: `Cuota vencida hace ${pluralDias(atraso)}` };
  }

  private avisoPorVencer(diasRestantes: number): string {
    return diasRestantes === 0
      ? 'Cuota vence hoy'
      : `Cuota por vencer en ${pluralDias(diasRestantes)}`;
  }
}
