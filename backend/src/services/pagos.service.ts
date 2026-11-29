import { PROFESORES } from '../interfaces/asistencias.interface';
import { ListQueryParams, PaginatedResult } from '../interfaces/common.interface';
import {
  ActualizarPagoInput,
  IPagosRepository,
  IPlanesPagosPort,
  ISociosPagosPort,
  METODOS_PAGO,
  PagoAttributes,
  PagoUpdateAttributes,
  RegistrarPagoInput,
  ResumenPagos,
} from '../interfaces/pagos.interface';
import { AppError } from '../middlewares/errorHandler';
import { DIAS_GRACIA } from '../utils/estadoCuota';
import { diaArgentina, diasEntre, sumarDias, turnoDelGimnasio } from '../utils/fechas';

export const MOTIVO_ANULACION_DEFAULT = 'Sin motivo informado';

export class PagosService {
  constructor(
    private readonly repository: IPagosRepository,
    private readonly socios: ISociosPagosPort,
    private readonly planes: IPlanesPagosPort,
    private readonly now: () => Date = () => new Date(),
  ) {}

  async list(query: ListQueryParams = {}): Promise<PaginatedResult<PagoAttributes>> {
    return this.repository.findAll(query);
  }

  async getById(id: string): Promise<PagoAttributes> {
    const found = await this.repository.findById(id);
    if (!found) throw new AppError('Pago no encontrado', 404);
    return found;
  }

  /**
   * Cobro de una cuota en un único punto de entrada:
   * valida socio y plan → calcula el período → emite comprobante → extiende el vencimiento del socio.
   */
  async registrar(input: RegistrarPagoInput): Promise<PagoAttributes> {
    if (!input.registrado_por || !PROFESORES.includes(input.registrado_por)) {
      throw new AppError('No se pudo identificar al profesor de la sesión', 401);
    }

    const socio = await this.socios.findById(input.socio_id);
    if (!socio) throw new AppError('No existe un socio con ese ID', 404);
    if (!socio.activo) throw new AppError('El socio está dado de baja: reactivarlo antes de cobrar', 409);

    const plan = await this.planes.findById(input.plan_id);
    if (!plan) throw new AppError('No existe un plan con ese ID', 404);

    const monto = input.monto ?? plan.precio;
    if (!(monto > 0)) throw new AppError('El monto debe ser mayor a 0', 400);

    const ahora = this.now();
    const hoy = diaArgentina(ahora);
    const periodo_desde = this.inicioDelPeriodo(socio.fecha_vencimiento, hoy);
    const periodo_hasta = sumarDias(periodo_desde, plan.duracion_dias);

    const pago = await this.repository.create({
      numero_comprobante: await this.siguienteComprobante(Number(hoy.slice(0, 4))),
      socio_id: socio.socio_id,
      socio_nombre: socio.socio_nombre,
      socio_dni: socio.socio_dni,
      plan_id: plan.plan_id,
      plan_nombre: plan.nombre,
      monto,
      metodo_pago: input.metodo_pago,
      fecha_pago: ahora.toISOString(),
      periodo_desde,
      periodo_hasta,
      registrado_por: input.registrado_por,
      turno: turnoDelGimnasio(ahora),
      created_at: ahora.toISOString(),
    });

    await this.socios.actualizarVencimiento(socio.socio_id, periodo_hasta);
    return pago;
  }

  async actualizar(id: string, data: ActualizarPagoInput): Promise<PagoAttributes> {
    const existing = await this.getById(id);
    if (existing.anulado) throw new AppError('No se puede editar un pago anulado', 409);

    const patch: PagoUpdateAttributes = {};
    if (data.metodo_pago !== undefined) {
      if (!METODOS_PAGO.includes(data.metodo_pago)) throw new AppError('Método de pago inválido', 400);
      patch.metodo_pago = data.metodo_pago;
    }
    if (data.monto !== undefined) {
      if (!(data.monto > 0)) throw new AppError('El monto debe ser mayor a 0', 400);
      patch.monto = data.monto;
    }

    if (Object.keys(patch).length === 0) {
      throw new AppError('No hay campos válidos para actualizar', 400);
    }

    const updated = await this.repository.update(id, patch);
    if (!updated) throw new AppError('Pago no encontrado', 404);
    return updated;
  }

  /** Anulación lógica: el comprobante queda en el historial. No retrocede el vencimiento del socio. */
  async anular(id: string, motivo?: string): Promise<PagoAttributes> {
    const existing = await this.getById(id);
    if (existing.anulado) throw new AppError('El pago ya está anulado', 409);

    const updated = await this.repository.update(id, {
      anulado: true,
      motivo_anulacion: motivo?.trim() || MOTIVO_ANULACION_DEFAULT,
    });
    if (!updated) throw new AppError('Pago no encontrado', 404);
    return updated;
  }

  /** Recaudación de los cobros vigentes (no anulados) que cumplen los filtros del listado. */
  async resumen(query: ListQueryParams = {}): Promise<ResumenPagos> {
    const pagos = (await this.repository.findAllMatching(query)).filter((pago) => !pago.anulado);

    const por_metodo = Object.fromEntries(METODOS_PAGO.map((metodo) => [metodo, 0])) as ResumenPagos['por_metodo'];
    for (const pago of pagos) por_metodo[pago.metodo_pago] += pago.monto;

    return {
      cantidad: pagos.length,
      monto_total: pagos.reduce((total, pago) => total + pago.monto, 0),
      por_metodo,
    };
  }

  /**
   * Cuota vigente o en gracia: el nuevo período sigue al vencimiento (no se pierden ni se regalan días).
   * Vencida hace más de DIAS_GRACIA: el período arranca hoy.
   */
  private inicioDelPeriodo(fechaVencimiento: string, hoy: string): string {
    return diasEntre(fechaVencimiento, hoy) > DIAS_GRACIA ? hoy : sumarDias(fechaVencimiento, 1);
  }

  private async siguienteComprobante(anio: number): Promise<string> {
    const numero = (await this.repository.countByYear(anio)) + 1;
    return `TF-${anio}-${String(numero).padStart(4, '0')}`;
  }
}
