import { EstadoSocio } from '../utils/estadoCuota';
import { SocioConEstado } from './socios.interface';

/** Lo que muestra cada fila de alertas: lo justo para llamar o cobrarle al socio. */
export type AlertaCuota = Pick<
  SocioConEstado,
  'id' | 'nombre' | 'apellido' | 'dni' | 'telefono' | 'fecha_vencimiento' | 'dias_para_vencer' | 'estado'
>;

export interface DashboardSummary {
  socios: {
    total: number;
    /** No dados de baja. */
    activos: number;
    por_estado: Record<EstadoSocio, number>;
  };
  /** POR_VENCER: vencen en 0 a 5 días, el más próximo primero. */
  alertas_vencimiento: AlertaCuota[];
  /** MORA_GRACIA: vencidos hace 1 a 5 días (todavía ingresan), el más atrasado primero. */
  en_gracia: AlertaCuota[];
}
