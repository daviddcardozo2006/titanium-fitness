import { describe, expect, it } from 'vitest';
import { calcularEstadoSocio, resultadoIngresoPorEstado } from './estadoCuota';

const HOY = '2026-11-30';

describe('calcularEstadoSocio', () => {
  it.each([
    ['2026-12-31', 'ACTIVO'], // vence en 31 días
    ['2026-12-06', 'ACTIVO'], // vence en 6 días
    ['2026-12-05', 'POR_VENCER'], // vence en 5 días
    ['2026-11-30', 'POR_VENCER'], // vence hoy
    ['2026-11-29', 'MORA_GRACIA'], // vencida hace 1 día
    ['2026-11-25', 'MORA_GRACIA'], // vencida hace 5 días
    ['2026-11-24', 'VENCIDO'], // vencida hace 6 días
  ] as const)('vencimiento %s → %s', (fechaVencimiento, esperado) => {
    expect(calcularEstadoSocio(fechaVencimiento, HOY)).toBe(esperado);
  });

  it('un socio dado de baja queda INACTIVO sin importar el vencimiento', () => {
    expect(calcularEstadoSocio('2026-12-31', HOY, false)).toBe('INACTIVO');
  });
});

describe('resultadoIngresoPorEstado', () => {
  it('traduce el estado del socio al resultado del check-in', () => {
    expect(resultadoIngresoPorEstado).toEqual({
      ACTIVO: 'HABILITADO',
      POR_VENCER: 'HABILITADO',
      MORA_GRACIA: 'EN_GRACIA',
      VENCIDO: 'DENEGADO',
      INACTIVO: 'DENEGADO',
    });
  });
});
