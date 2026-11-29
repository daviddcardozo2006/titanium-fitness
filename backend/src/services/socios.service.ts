import { PROFESORES } from '../interfaces/asistencias.interface';
import { ListQueryParams, PaginatedResult } from '../interfaces/common.interface';
import {
  ActualizarSocioInput,
  CrearSocioInput,
  IPlanesSociosPort,
  ISociosRepository,
  SocioConEstado,
  SocioUpdateAttributes,
} from '../interfaces/socios.interface';
import { AppError } from '../middlewares/errorHandler';
import { DIAS_GRACIA } from '../utils/estadoCuota';
import { diaArgentina, sumarDias } from '../utils/fechas';

const DNI_REGEX = /^\d{7,8}$/;

export class SociosService {
  constructor(
    private readonly repository: ISociosRepository,
    private readonly planes: IPlanesSociosPort,
    private readonly now: () => Date = () => new Date(),
  ) {}

  async list(query: ListQueryParams = {}): Promise<PaginatedResult<SocioConEstado>> {
    return this.repository.findAll(query);
  }

  async getById(id: string): Promise<SocioConEstado> {
    const socio = await this.repository.findById(id);
    if (!socio) throw new AppError('Socio no encontrado', 404);
    return socio;
  }

  /** Portal del socio: solo puede ver la ficha vinculada a su cuenta. */
  async getPropio(id: string, socioIdDeLaCuenta: string | null): Promise<SocioConEstado> {
    if (!socioIdDeLaCuenta || socioIdDeLaCuenta !== id) {
      throw new AppError('Solo podés consultar tu propia ficha de socio', 403);
    }
    return this.getById(id);
  }

  /**
   * Alta: DNI único y plan existente. El vencimiento queda fuera de la gracia, así el socio
   * no puede ingresar hasta que se le cobre la primera cuota (y ese período arranca el día del cobro).
   */
  async crear(input: CrearSocioInput): Promise<SocioConEstado> {
    if (!input.created_by || !PROFESORES.includes(input.created_by)) {
      throw new AppError('No se pudo identificar al profesor de la sesión', 401);
    }

    const dni = this.normalizarDni(input.dni);
    await this.validarDniLibre(dni);
    await this.validarPlan(input.plan_actual);

    const hoy = diaArgentina(this.now());
    return this.repository.create({
      dni,
      nombre: input.nombre.trim(),
      apellido: input.apellido.trim(),
      email: input.email ?? null,
      telefono: input.telefono ?? null,
      apto_medico_vigente: input.apto_medico_vigente,
      fecha_vencimiento: sumarDias(hoy, -(DIAS_GRACIA + 1)),
      plan_actual: input.plan_actual,
      created_by: input.created_by,
    });
  }

  /** Edición de datos personales, apto médico y plan. `activo: true` reactiva una baja. El vencimiento lo maneja pagos. */
  async actualizar(id: string, input: ActualizarSocioInput): Promise<SocioConEstado> {
    await this.getById(id);

    const patch: SocioUpdateAttributes = {};
    if (input.dni !== undefined) {
      patch.dni = this.normalizarDni(input.dni);
      await this.validarDniLibre(patch.dni, id);
    }
    if (input.nombre !== undefined) patch.nombre = input.nombre.trim();
    if (input.apellido !== undefined) patch.apellido = input.apellido.trim();
    if (input.email !== undefined) patch.email = input.email;
    if (input.telefono !== undefined) patch.telefono = input.telefono;
    if (input.apto_medico_vigente !== undefined) patch.apto_medico_vigente = input.apto_medico_vigente;
    if (input.plan_actual !== undefined) {
      await this.validarPlan(input.plan_actual);
      patch.plan_actual = input.plan_actual;
    }
    if (input.activo !== undefined) patch.activo = input.activo;

    if (Object.keys(patch).length === 0) {
      throw new AppError('No hay campos válidos para actualizar', 400);
    }

    const updated = await this.repository.update(id, patch);
    if (!updated) throw new AppError('Socio no encontrado', 404);
    return updated;
  }

  /** Baja lógica: el socio queda INACTIVO y conserva su historial de pagos y asistencias. */
  async darDeBaja(id: string): Promise<SocioConEstado> {
    const socio = await this.getById(id);
    if (!socio.activo) throw new AppError('El socio ya está dado de baja', 409);

    const updated = await this.repository.softDelete(id);
    if (!updated) throw new AppError('Socio no encontrado', 404);
    return updated;
  }

  private normalizarDni(raw: string): string {
    const dni = raw.replace(/[.\s-]/g, '');
    if (!DNI_REGEX.test(dni)) throw new AppError('DNI inválido: debe tener 7 u 8 dígitos', 400);
    return dni;
  }

  private async validarDniLibre(dni: string, idActual?: string): Promise<void> {
    const existente = await this.repository.findByDni(dni);
    if (existente && existente.id !== idActual) {
      throw new AppError(`Ya existe un socio con el DNI ${dni} (${existente.nombre} ${existente.apellido})`, 409);
    }
  }

  private async validarPlan(planId: string): Promise<void> {
    const plan = await this.planes.findById(planId);
    if (!plan || !plan.activo) throw new AppError('No existe un plan vigente con ese ID', 404);
  }
}
