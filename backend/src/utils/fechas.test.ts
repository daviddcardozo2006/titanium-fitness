import { describe, expect, it } from 'vitest';
import { diaArgentina, diasDesdeHoy, diasEntre, sumarDias, turnoDelGimnasio } from './fechas';

describe('turnoDelGimnasio', () => {
  it.each([
    ['2026-11-30T07:30:00-03:00', 'MAÑANA'],
    ['2026-11-30T12:59:00-03:00', 'MAÑANA'],
    ['2026-11-30T13:00:00-03:00', 'TARDE'],
    ['2026-11-30T17:59:00-03:00', 'TARDE'],
    ['2026-11-30T18:00:00-03:00', 'NOCHE'],
    ['2026-11-30T22:15:00-03:00', 'NOCHE'],
  ] as const)('%s → %s', (iso, esperado) => {
    expect(turnoDelGimnasio(new Date(iso))).toBe(esperado);
  });
});

describe('diaArgentina', () => {
  it('devuelve el día calendario en hora de Argentina (UTC-3)', () => {
    expect(diaArgentina(new Date('2026-11-30T12:00:00Z'))).toBe('2026-11-30');
  });

  it('antes de las 03:00 UTC todavía es el día anterior en Argentina', () => {
    expect(diaArgentina(new Date('2026-12-01T02:30:00Z'))).toBe('2026-11-30');
  });
});

describe('diasEntre', () => {
  it('cuenta días de calendario de "desde" a "hasta"', () => {
    expect(diasEntre('2026-11-25', '2026-11-30')).toBe(5);
    expect(diasEntre('2026-11-30', '2026-11-25')).toBe(-5);
    expect(diasEntre('2026-11-30', '2026-11-30')).toBe(0);
  });

  it('cruza fin de mes y de año', () => {
    expect(diasEntre('2026-12-30', '2027-01-02')).toBe(3);
  });
});

describe('sumarDias', () => {
  it('suma y resta días respetando el calendario', () => {
    expect(sumarDias('2026-11-30', 30)).toBe('2026-12-30');
    expect(sumarDias('2026-03-01', -1)).toBe('2026-02-28');
  });
});

describe('diasDesdeHoy', () => {
  it('genera fechas relativas al día de hoy para que los mocks no queden desactualizados', () => {
    const hoy = new Date('2026-11-30T15:00:00Z');
    expect(diasDesdeHoy(3, hoy)).toBe('2026-12-03');
    expect(diasDesdeHoy(-10, hoy)).toBe('2026-11-20');
    expect(diasDesdeHoy(0, hoy)).toBe('2026-11-30');
  });
});
