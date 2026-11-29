import { beforeEach, describe, expect, it } from 'vitest';
import { PagosService } from '../services/pagos.service';
import { PagosRepository, PlanesPagosAdapter, SociosPagosAdapter } from './pagos.repository';
import { PlanesRepository } from './planes.repository';
import { SociosRepository } from './socios.repository';

describe('adaptadores de pagos sobre socios y planes', () => {
  let padron: SociosRepository;
  let socios: SociosPagosAdapter;

  beforeEach(() => {
    padron = new SociosRepository();
    socios = new SociosPagosAdapter(padron);
  });

  it('mapea el socio del padrón a SocioCuotaInfo con nombre y apellido juntos', async () => {
    const socio = await padron.findById('19');

    expect(await socios.findById('19')).toEqual({
      socio_id: '19',
      socio_nombre: 'Ezequiel Molina',
      socio_dni: '26678901',
      fecha_vencimiento: socio?.fecha_vencimiento,
      activo: true,
    });
  });

  it('devuelve null si el socio no existe', async () => {
    expect(await socios.findById('999')).toBeNull();
  });

  it('respeta la baja lógica del padrón', async () => {
    expect((await socios.findById('22'))?.activo).toBe(false);
  });

  it('guarda el nuevo vencimiento en el padrón', async () => {
    await socios.actualizarVencimiento('19', '2027-01-15');
    expect((await padron.findById('19'))?.fecha_vencimiento).toBe('2027-01-15');
  });

  it('mapea el plan del catálogo a PlanPagoInfo', async () => {
    const planes = new PlanesPagosAdapter(new PlanesRepository());

    expect(await planes.findById('2')).toEqual({
      plan_id: '2',
      nombre: '3 Veces por Semana',
      precio: 30000,
      duracion_dias: 30,
    });
    expect(await planes.findById('99')).toBeNull();
  });

  it('un cobro deja al socio vencido como ACTIVO en el padrón (demo V4)', async () => {
    const service = new PagosService(new PagosRepository([]), socios, new PlanesPagosAdapter(new PlanesRepository()));
    expect((await padron.findById('19'))?.estado).toBe('VENCIDO');

    await service.registrar({ socio_id: '19', plan_id: '2', metodo_pago: 'EFECTIVO', registrado_por: 'Lauti' });

    const socio = await padron.findById('19');
    expect(socio?.estado).toBe('ACTIVO');
    expect(socio?.dias_para_vencer).toBe(30);
  });
});
