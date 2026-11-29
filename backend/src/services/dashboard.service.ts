import { AlertaCuota, DashboardSummary } from '../interfaces/dashboard.interface';
import { ISociosRepository, SocioConEstado } from '../interfaces/socios.interface';
import { ESTADOS_SOCIO, EstadoSocio } from '../utils/estadoCuota';

const toAlerta = ({ id, nombre, apellido, dni, telefono, fecha_vencimiento, dias_para_vencer, estado }: SocioConEstado): AlertaCuota => ({
  id,
  nombre,
  apellido,
  dni,
  telefono,
  fecha_vencimiento,
  dias_para_vencer,
  estado,
});

/**
 * KPI del padrón y alertas de vencimiento. El estado de cada socio ya viene calculado por el repositorio
 * con calcularEstadoSocio, así que el dashboard, el check-in y el listado nunca se contradicen.
 * La recaudación y los ingresos los toma el frontend de /pagos/resumen y /asistencias.
 */
export class DashboardService {
  constructor(private readonly socios: ISociosRepository) {}

  async summary(): Promise<DashboardSummary> {
    const padron = await this.socios.findAllMatching({ sortBy: 'dias_para_vencer', order: 'asc' });

    const por_estado = Object.fromEntries(ESTADOS_SOCIO.map((estado) => [estado, 0])) as Record<EstadoSocio, number>;
    for (const socio of padron) por_estado[socio.estado] += 1;

    return {
      socios: {
        total: padron.length,
        activos: padron.filter((socio) => socio.activo).length,
        por_estado,
      },
      alertas_vencimiento: padron.filter((socio) => socio.estado === 'POR_VENCER').map(toAlerta),
      en_gracia: padron.filter((socio) => socio.estado === 'MORA_GRACIA').map(toAlerta),
    };
  }
}
