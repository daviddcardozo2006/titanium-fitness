import { beforeEach, describe, expect, it } from 'vitest';
import { AsistenciasService } from '../services/asistencias.service';
import { diaArgentina, sumarDias } from '../utils/fechas';
import { AsistenciasRepository, SociosCuotaAdapter } from './asistencias.repository';
import { SociosRepository } from './socios.repository';

describe('SociosCuotaAdapter sobre el padrón de socios', () => {
  let padron: SociosRepository;
  let adapter: SociosCuotaAdapter;

  beforeEach(() => {
    padron = new SociosRepository();
    adapter = new SociosCuotaAdapter(padron);
  });

  it('mapea el socio por DNI a SocioCuotaInfo con nombre y apellido juntos', async () => {
    const socio = await padron.findByDni('26678901');

    expect(await adapter.findByDni('26678901')).toEqual({
      socio_id: '19',
      socio_nombre: 'Ezequiel Molina',
      socio_dni: '26678901',
      fecha_vencimiento: socio?.fecha_vencimiento,
      activo: true,
    });
  });

  it('devuelve null si el DNI no existe', async () => {
    expect(await adapter.findByDni('11111111')).toBeNull();
  });

  it('un socio vencido pasa de DENEGADO a HABILITADO cuando el pago extiende su vencimiento (demo V4)', async () => {
    const service = new AsistenciasService(new AsistenciasRepository([]), adapter);
    const checkIn = () => service.checkIn({ dni: '26678901', metodo_validacion: 'DNI', registrado_por: 'Lauti' });

    expect((await checkIn()).estado_cuota_al_ingresar).toBe('DENEGADO');

    await padron.actualizarVencimiento('19', sumarDias(diaArgentina(new Date()), 30));

    expect((await checkIn()).estado_cuota_al_ingresar).toBe('HABILITADO');
  });
});

describe('AsistenciasRepository: filtro por fecha (desde / hasta)', () => {
  const repo = new AsistenciasRepository();

  it('filtra por día calendario de Argentina, con los dos extremos incluidos', async () => {
    const { data, meta } = await repo.findAll({ desde: '2026-11-24', hasta: '2026-11-24', limit: 100 });

    expect(meta.total).toBe(8);
    expect(data.every((a) => diaArgentina(new Date(a.fecha_hora_ingreso)) === '2026-11-24')).toBe(true);
  });

  it('acepta solo desde o solo hasta, y se combina con los otros filtros', async () => {
    expect((await repo.findAll({ desde: '2026-11-27' })).meta.total).toBe(3);
    expect((await repo.findAll({ hasta: '2026-11-23', estado_cuota_al_ingresar: 'DENEGADO' })).meta.total).toBe(2);
  });
});
