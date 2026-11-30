import { PlanAttributes } from '../interfaces/planes.interface';

const CREATED_AT = '2026-11-01T12:00:00.000Z';

export const planesMock: PlanAttributes[] = [
  {
    id: '1',
    nombre: 'Pase Libre Mensual',
    descripcion: 'Acceso todos los días, en cualquier turno, durante 30 días.',
    precio: 38000,
    duracion_dias: 30,
    activo: true,
    created_at: CREATED_AT,
  },
  {
    id: '2',
    nombre: '3 Veces por Semana',
    descripcion: 'Hasta 3 ingresos por semana durante 30 días.',
    precio: 30000,
    duracion_dias: 30,
    activo: true,
    created_at: CREATED_AT,
  },
  {
    id: '3',
    nombre: 'Pase Diario',
    descripcion: 'Un ingreso en el día.',
    precio: 6000,
    duracion_dias: 1,
    activo: true,
    created_at: CREATED_AT,
  },
  {
    id: '4',
    nombre: 'Trimestral',
    descripcion: 'Pase libre durante 90 días con precio bonificado.',
    precio: 102000,
    duracion_dias: 90,
    activo: true,
    created_at: CREATED_AT,
  },
];
