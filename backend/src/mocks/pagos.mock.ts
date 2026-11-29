import { Profesor } from '../interfaces/asistencias.interface';
import { MetodoPago, PagoAttributes, PlanPagoInfo } from '../interfaces/pagos.interface';
import { diaArgentina, diasDesdeHoy, sumarDias, turnoDelGimnasio } from '../utils/fechas';
import { sociosCuotaMock } from './asistencias.mock';

/** Mismos planes que planes.mock.ts (David). */
export const planesPagoMock: PlanPagoInfo[] = [
  { plan_id: '1', nombre: 'Pase Libre Mensual', precio: 38000, duracion_dias: 30 },
  { plan_id: '2', nombre: '3 Veces por Semana', precio: 30000, duracion_dias: 30 },
  { plan_id: '3', nombre: 'Pase Diario', precio: 6000, duracion_dias: 1 },
  { plan_id: '4', nombre: 'Trimestral', precio: 102000, duracion_dias: 90 },
];

interface PagoSeed {
  socio_id: string;
  plan_id: string;
  metodo_pago: MetodoPago;
  hora: string; // HH:MM, hora Argentina
  registrado_por: Profesor;
  /** Si está, es un cobro anulado del mismo período (no cambia el vencimiento). */
  anulado?: string;
}

/**
 * Último pago de cada socio "1" a "25" (socios de asistencias.mock.ts / socios.mock.ts):
 * periodo_hasta coincide con su vencimiento, así el estado de cuota es coherente en
 * socios, pagos y check-in. Las fechas son relativas a hoy.
 */
const seeds: PagoSeed[] = [
  { socio_id: '1', plan_id: '1', metodo_pago: 'EFECTIVO', hora: '08:15', registrado_por: 'Fer' },
  { socio_id: '2', plan_id: '2', metodo_pago: 'TRANSFERENCIA', hora: '14:40', registrado_por: 'Lauti' },
  { socio_id: '3', plan_id: '1', metodo_pago: 'MERCADO_PAGO', hora: '19:05', registrado_por: 'Ale' },
  { socio_id: '4', plan_id: '1', metodo_pago: 'EFECTIVO', hora: '09:30', registrado_por: 'Fer' },
  { socio_id: '5', plan_id: '2', metodo_pago: 'EFECTIVO', hora: '15:10', registrado_por: 'Lauti' },
  { socio_id: '6', plan_id: '1', metodo_pago: 'TRANSFERENCIA', hora: '20:20', registrado_por: 'Fer' },
  { socio_id: '7', plan_id: '2', metodo_pago: 'MERCADO_PAGO', hora: '10:45', registrado_por: 'Fer' },
  { socio_id: '8', plan_id: '1', metodo_pago: 'EFECTIVO', hora: '16:30', registrado_por: 'Lauti' },
  { socio_id: '9', plan_id: '2', metodo_pago: 'TRANSFERENCIA', hora: '21:00', registrado_por: 'Ale' },
  { socio_id: '10', plan_id: '1', metodo_pago: 'MERCADO_PAGO', hora: '07:50', registrado_por: 'Fer' },
  { socio_id: '11', plan_id: '1', metodo_pago: 'EFECTIVO', hora: '13:25', registrado_por: 'Lauti' },
  { socio_id: '12', plan_id: '2', metodo_pago: 'EFECTIVO', hora: '18:45', registrado_por: 'Ale' },
  { socio_id: '13', plan_id: '1', metodo_pago: 'TRANSFERENCIA', hora: '11:10', registrado_por: 'Fer' },
  { socio_id: '14', plan_id: '2', metodo_pago: 'MERCADO_PAGO', hora: '17:05', registrado_por: 'Lauti' },
  { socio_id: '15', plan_id: '1', metodo_pago: 'EFECTIVO', hora: '19:40', registrado_por: 'Fer' },
  { socio_id: '16', plan_id: '1', metodo_pago: 'TRANSFERENCIA', hora: '08:55', registrado_por: 'Fer' },
  { socio_id: '17', plan_id: '2', metodo_pago: 'EFECTIVO', hora: '15:50', registrado_por: 'Lauti' },
  { socio_id: '18', plan_id: '1', metodo_pago: 'MERCADO_PAGO', hora: '20:35', registrado_por: 'Ale' },
  { socio_id: '19', plan_id: '2', metodo_pago: 'EFECTIVO', hora: '09:05', registrado_por: 'Fer' },
  { socio_id: '20', plan_id: '1', metodo_pago: 'TRANSFERENCIA', hora: '14:15', registrado_por: 'Lauti' },
  { socio_id: '21', plan_id: '2', metodo_pago: 'EFECTIVO', hora: '18:10', registrado_por: 'Fer' },
  { socio_id: '22', plan_id: '4', metodo_pago: 'TRANSFERENCIA', hora: '10:20', registrado_por: 'Fer' },
  { socio_id: '23', plan_id: '1', metodo_pago: 'MERCADO_PAGO', hora: '16:05', registrado_por: 'Lauti' },
  { socio_id: '24', plan_id: '2', metodo_pago: 'EFECTIVO', hora: '21:15', registrado_por: 'Ale' },
  { socio_id: '25', plan_id: '4', metodo_pago: 'TRANSFERENCIA', hora: '12:00', registrado_por: 'Fer' },
  // Cobros anulados para demostrar trazabilidad.
  { socio_id: '8', plan_id: '1', metodo_pago: 'EFECTIVO', hora: '16:34', registrado_por: 'Lauti', anulado: 'Cobro duplicado' },
  { socio_id: '13', plan_id: '1', metodo_pago: 'EFECTIVO', hora: '11:02', registrado_por: 'Fer', anulado: 'Método de pago incorrecto: era transferencia' },
];

const buildPago = (seed: PagoSeed): Omit<PagoAttributes, 'id' | 'numero_comprobante'> => {
  const socio = sociosCuotaMock.find((s) => s.id === seed.socio_id);
  const plan = planesPagoMock.find((p) => p.plan_id === seed.plan_id);
  if (!socio || !plan) throw new Error(`Pago mock inválido: socio ${seed.socio_id} / plan ${seed.plan_id}`);

  const periodo_hasta = diasDesdeHoy(socio.diasParaVencer);
  const periodo_desde = sumarDias(periodo_hasta, -plan.duracion_dias);
  const fecha = new Date(`${periodo_desde}T${seed.hora}:00-03:00`);

  return {
    socio_id: socio.id,
    socio_nombre: socio.nombre,
    socio_dni: socio.dni,
    plan_id: plan.plan_id,
    plan_nombre: plan.nombre,
    monto: plan.precio,
    metodo_pago: seed.metodo_pago,
    fecha_pago: fecha.toISOString(),
    periodo_desde,
    periodo_hasta,
    registrado_por: seed.registrado_por,
    turno: turnoDelGimnasio(fecha),
    anulado: Boolean(seed.anulado),
    motivo_anulacion: seed.anulado ?? null,
    created_at: fecha.toISOString(),
  };
};

const anioArgentina = (iso: string): string => diaArgentina(new Date(iso)).slice(0, 4);

/** IDs y comprobantes en orden cronológico, numerados por año como en la caja real. */
export const pagosMock: PagoAttributes[] = seeds
  .map(buildPago)
  .sort((a, b) => a.fecha_pago.localeCompare(b.fecha_pago))
  .map((pago, index, ordenados) => {
    const anio = anioArgentina(pago.fecha_pago);
    const numero = ordenados.slice(0, index + 1).filter((p) => anioArgentina(p.fecha_pago) === anio).length;
    return {
      ...pago,
      id: String(index + 1),
      numero_comprobante: `TF-${anio}-${String(numero).padStart(4, '0')}`,
    };
  });
