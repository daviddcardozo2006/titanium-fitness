import { ListQueryParams, PaginatedResult } from '../interfaces/common.interface';
import {
  AsistenciaAttributes,
  AsistenciaCreationAttributes,
  AsistenciaUpdateAttributes,
  IAsistenciasRepository,
  ICuotaSocioProvider,
  SocioCuotaInfo,
} from '../interfaces/asistencias.interface';
import { ISociosRepository } from '../interfaces/socios.interface';
import { asistenciasMock, sociosCuotaMock } from '../mocks/asistencias.mock';
import { diaArgentina } from '../utils/fechas';
import { processMockQuery } from '../utils/queryProcessor';

/**
 * Implementación en memoria. En la entrega final se reemplaza por
 * SequelizeAsistenciasRepository (findAndCountAll, findByPk, create, update, destroy)
 * sin tocar el service, el controller ni el Frontend.
 */
export class AsistenciasRepository implements IAsistenciasRepository {
  private items: AsistenciaAttributes[];

  constructor(initialData: AsistenciaAttributes[] = asistenciasMock) {
    this.items = initialData.map((item) => ({ ...item }));
  }

  async findAll(query: ListQueryParams = {}): Promise<PaginatedResult<AsistenciaAttributes>> {
    return processMockQuery(this.filtrarPorFecha(query), query, {
      searchableFields: ['socio_nombre', 'socio_dni'],
      filterableFields: ['estado_cuota_al_ingresar', 'metodo_validacion', 'registrado_por'],
      sortableFields: [
        'fecha_hora_ingreso',
        'socio_nombre',
        'socio_dni',
        'estado_cuota_al_ingresar',
        'metodo_validacion',
        'registrado_por',
      ],
      defaultSortBy: 'fecha_hora_ingreso',
      defaultOrder: 'desc',
    });
  }

  async findById(id: string): Promise<AsistenciaAttributes | null> {
    const found = this.items.find((item) => item.id === id);
    return found ? { ...found } : null;
  }

  async findAcceptedByDniSince(dni: string, sinceIso: string): Promise<AsistenciaAttributes[]> {
    const since = Date.parse(sinceIso);
    return this.items
      .filter(
        (item) =>
          item.socio_dni === dni &&
          item.estado_cuota_al_ingresar !== 'DENEGADO' &&
          Date.parse(item.fecha_hora_ingreso) >= since,
      )
      .map((item) => ({ ...item }));
  }

  async create(data: AsistenciaCreationAttributes): Promise<AsistenciaAttributes> {
    const maxId = this.items.reduce((max, item) => Math.max(max, Number(item.id) || 0), 0);
    const created: AsistenciaAttributes = {
      ...data,
      id: data.id ?? String(maxId + 1),
      observacion: data.observacion ?? null,
      created_at: data.created_at ?? new Date().toISOString(),
    };
    this.items.push(created);
    return { ...created };
  }

  async update(id: string, data: AsistenciaUpdateAttributes): Promise<AsistenciaAttributes | null> {
    const index = this.items.findIndex((item) => item.id === id);
    if (index === -1) return null;
    this.items[index] = { ...this.items[index], ...data };
    return { ...this.items[index] };
  }

  async remove(id: string): Promise<boolean> {
    const index = this.items.findIndex((item) => item.id === id);
    if (index === -1) return false;
    this.items.splice(index, 1);
    return true;
  }
  /** Filtro por rango de días (desde / hasta, YYYY-MM-DD) sobre la hora de ingreso en Argentina. */
  private filtrarPorFecha(query: ListQueryParams): AsistenciaAttributes[] {
    const desde = typeof query.desde === 'string' ? query.desde : undefined;
    const hasta = typeof query.hasta === 'string' ? query.hasta : undefined;
    if (!desde && !hasta) return this.items;

    return this.items.filter((item) => {
      const dia = diaArgentina(new Date(item.fecha_hora_ingreso));
      return (!desde || dia >= desde) && (!hasta || dia <= hasta);
    });
  }

}

const ARG_OFFSET_MS = 3 * 60 * 60 * 1000;
const MS_DAY = 24 * 60 * 60 * 1000;

/** Proveedor mock de cuotas: calcula el vencimiento relativo al día actual (hora Argentina). */
export class MockCuotaSocioProvider implements ICuotaSocioProvider {
  async findByDni(dni: string): Promise<SocioCuotaInfo | null> {
    const socio = sociosCuotaMock.find((s) => s.dni === dni);
    if (!socio) return null;

    const hoy = new Date(Date.now() - ARG_OFFSET_MS).toISOString().slice(0, 10);
    const vencimiento = new Date(Date.parse(hoy) + socio.diasParaVencer * MS_DAY)
      .toISOString()
      .slice(0, 10);

    return {
      socio_id: socio.id,
      socio_nombre: socio.nombre,
      socio_dni: socio.dni,
      fecha_vencimiento: vencimiento,
      activo: socio.activo !== false,
    };
  }
}

/** Adaptador sobre el padrón compartido: el check-in ve los vencimientos que extienden los pagos. */
export class SociosCuotaAdapter implements ICuotaSocioProvider {
  constructor(private readonly socios: Pick<ISociosRepository, 'findByDni'>) {}

  async findByDni(dni: string): Promise<SocioCuotaInfo | null> {
    const s = await this.socios.findByDni(dni);
    if (!s) return null;

    return {
      socio_id: s.id,
      socio_nombre: `${s.nombre} ${s.apellido}`,
      socio_dni: s.dni,
      fecha_vencimiento: s.fecha_vencimiento,
      activo: s.activo,
    };
  }
}
