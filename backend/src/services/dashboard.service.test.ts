import { beforeEach, describe, expect, it } from 'vitest';
import { buildSociosMock } from '../mocks/socios.mock';
import { SociosRepository } from '../repositories/socios.repository';
import { DashboardService } from './dashboard.service';

const DIA = 24 * 60 * 60 * 1000;

describe('DashboardService', () => {
  let ahora: Date;
  let repository: SociosRepository;
  let service: DashboardService;

  beforeEach(() => {
    ahora = new Date('2026-11-30T15:00:00-03:00');
    repository = new SociosRepository(buildSociosMock(ahora), () => ahora);
    service = new DashboardService(repository);
  });

  it('cuenta los socios por estado de cuota con la regla única', async () => {
    const { socios } = await service.summary();
    expect(socios).toEqual({
      total: 25,
      activos: 24,
      por_estado: { ACTIVO: 13, POR_VENCER: 5, MORA_GRACIA: 3, VENCIDO: 3, INACTIVO: 1 },
    });
  });

  it('lista las alertas a 5 días con el vencimiento más próximo primero', async () => {
    const { alertas_vencimiento } = await service.summary();
    expect(alertas_vencimiento.map((a) => [a.id, a.dias_para_vencer])).toEqual([
      ['15', 0],
      ['14', 1],
      ['9', 2],
      ['6', 3],
      ['13', 4],
    ]);
    expect(alertas_vencimiento[0]).toEqual({
      id: '15',
      nombre: 'Lautaro',
      apellido: 'Ruiz',
      dni: '27567890',
      telefono: '381-4512315',
      fecha_vencimiento: '2026-11-30',
      dias_para_vencer: 0,
      estado: 'POR_VENCER',
    });
  });

  it('lista a los socios en gracia con el más atrasado primero', async () => {
    const { en_gracia } = await service.summary();
    expect(en_gracia.map((a) => a.id)).toEqual(['18', '17', '16']);
  });

  it('no incluye socios dados de baja en las alertas', async () => {
    await repository.update('6', { activo: false });
    const { alertas_vencimiento, socios } = await service.summary();
    expect(alertas_vencimiento.map((a) => a.id)).not.toContain('6');
    expect(socios.por_estado.INACTIVO).toBe(2);
  });

  it('refleja un pago registrado: el socio sale de las alertas', async () => {
    await repository.actualizarVencimiento('6', '2026-12-30');
    const { alertas_vencimiento } = await service.summary();
    expect(alertas_vencimiento.map((a) => a.id)).not.toContain('6');
  });

  it('se actualiza solo con el paso de los días', async () => {
    ahora = new Date(ahora.getTime() + 3 * DIA);
    const { alertas_vencimiento, en_gracia } = await service.summary();
    expect(alertas_vencimiento.map((a) => a.id)).toContain('12');
    expect(en_gracia.map((a) => a.id)).toEqual(expect.arrayContaining(['15', '14', '9']));
  });
});
