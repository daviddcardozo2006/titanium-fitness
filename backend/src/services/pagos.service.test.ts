import { beforeEach, describe, expect, it } from 'vitest';
import { SocioCuotaInfo } from '../interfaces/asistencias.interface';
import { ISociosPagosPort, RegistrarPagoInput } from '../interfaces/pagos.interface';
import { MockPlanesPagosPort, PagosRepository } from '../repositories/pagos.repository';
import { sumarDias } from '../utils/fechas';
import { PagosService } from './pagos.service';

const HOY = '2026-11-30';

/** Socios controlados por el test (vencimiento relativo a HOY). */
class FakeSociosPort implements ISociosPagosPort {
  private socios = new Map<string, SocioCuotaInfo>();

  add(id: string, diasParaVencer: number, activo = true): void {
    this.socios.set(id, {
      socio_id: id,
      socio_nombre: `Socio ${id}`,
      socio_dni: `3000000${id}`,
      fecha_vencimiento: sumarDias(HOY, diasParaVencer),
      activo,
    });
  }

  async findById(socioId: string): Promise<SocioCuotaInfo | null> {
    const socio = this.socios.get(socioId);
    return socio ? { ...socio } : null;
  }

  async actualizarVencimiento(socioId: string, fechaVencimiento: string): Promise<void> {
    const socio = this.socios.get(socioId);
    if (socio) socio.fecha_vencimiento = fechaVencimiento;
  }
}

const PLANES = new MockPlanesPagosPort([
  { plan_id: '1', nombre: 'Pase Libre Mensual', precio: 38000, duracion_dias: 30 },
  { plan_id: '4', nombre: 'Trimestral', precio: 102000, duracion_dias: 90 },
]);

describe('PagosService', () => {
  let socios: FakeSociosPort;
  let repository: PagosRepository;
  let service: PagosService;
  let ahora: Date;

  const registrar = (extra: Partial<RegistrarPagoInput> = {}) =>
    service.registrar({
      socio_id: '1',
      plan_id: '1',
      metodo_pago: 'EFECTIVO',
      registrado_por: 'Lauti',
      ...extra,
    });

  beforeEach(() => {
    socios = new FakeSociosPort();
    socios.add('1', -20); // vencido hace 20 días
    repository = new PagosRepository([]);
    ahora = new Date(`${HOY}T15:30:00-03:00`);
    service = new PagosService(repository, socios, PLANES, () => ahora);
  });

  describe('registrar - validaciones', () => {
    it.each([0, -1500])('rechaza un monto de %s con error 400', async (monto) => {
      await expect(registrar({ monto })).rejects.toMatchObject({ statusCode: 400 });
    });

    it('rechaza con 404 si el socio no existe', async () => {
      await expect(registrar({ socio_id: '99' })).rejects.toMatchObject({ statusCode: 404 });
    });

    it('rechaza con 404 si el plan no existe', async () => {
      await expect(registrar({ plan_id: '99' })).rejects.toMatchObject({ statusCode: 404 });
    });

    it('rechaza con 409 si el socio está dado de baja', async () => {
      socios.add('2', 10, false);
      await expect(registrar({ socio_id: '2' })).rejects.toMatchObject({ statusCode: 409 });
    });

    it('rechaza con 401 si no se identifica al profesor de la sesión', async () => {
      await expect(registrar({ registrado_por: undefined })).rejects.toMatchObject({ statusCode: 401 });
    });
  });

  describe('registrar - cobro', () => {
    it('genera numero_comprobante correlativo por año y calcula periodo_hasta a +30 días', async () => {
      const primero = await registrar();
      socios.add('2', -20);
      const segundo = await registrar({ socio_id: '2' });

      expect(primero.numero_comprobante).toBe('TF-2026-0001');
      expect(segundo.numero_comprobante).toBe('TF-2026-0002');
      expect(primero.periodo_desde).toBe(HOY);
      expect(primero.periodo_hasta).toBe('2026-12-30');
    });

    it('cobra el precio del plan si no se informa monto y guarda los datos del socio y del plan', async () => {
      const pago = await registrar();

      expect(pago).toMatchObject({
        id: '1',
        socio_nombre: 'Socio 1',
        socio_dni: '30000001',
        plan_nombre: 'Pase Libre Mensual',
        monto: 38000,
        metodo_pago: 'EFECTIVO',
        registrado_por: 'Lauti',
        turno: 'TARDE',
        anulado: false,
        motivo_anulacion: null,
        fecha_pago: ahora.toISOString(),
      });
    });

    it('respeta un monto informado distinto del precio del plan', async () => {
      const pago = await registrar({ monto: 30000 });
      expect(pago.monto).toBe(30000);
    });

    it('renovación anticipada: el nuevo período arranca al día siguiente del vencimiento vigente', async () => {
      socios.add('3', 4); // vence el 2026-12-04
      const pago = await registrar({ socio_id: '3' });

      expect(pago.periodo_desde).toBe('2026-12-05');
      expect(pago.periodo_hasta).toBe('2027-01-04');
    });

    it('pago en período de gracia: se cubren los días adeudados desde el vencimiento', async () => {
      socios.add('4', -3); // venció el 2026-11-27
      const pago = await registrar({ socio_id: '4' });

      expect(pago.periodo_desde).toBe('2026-11-28');
    });

    it('usa la duración del plan para el período', async () => {
      const pago = await registrar({ plan_id: '4' });
      expect(pago.periodo_hasta).toBe('2027-02-28');
    });

    it('extiende el vencimiento del socio hasta periodo_hasta', async () => {
      const pago = await registrar();
      const socio = await socios.findById('1');

      expect(socio?.fecha_vencimiento).toBe(pago.periodo_hasta);
    });
  });

  describe('anular', () => {
    it('anulación lógica: marca anulado con motivo y conserva el registro', async () => {
      const pago = await registrar();

      const anulado = await service.anular(pago.id, 'Cobro duplicado');

      expect(anulado).toMatchObject({ id: pago.id, anulado: true, motivo_anulacion: 'Cobro duplicado' });
      expect(await service.getById(pago.id)).toMatchObject({ anulado: true, monto: 38000 });
    });

    it('usa un motivo por defecto si no se informa', async () => {
      const pago = await registrar();
      const anulado = await service.anular(pago.id);
      expect(anulado.motivo_anulacion).toBe('Sin motivo informado');
    });

    it('rechaza con 409 anular un pago ya anulado', async () => {
      const pago = await registrar();
      await service.anular(pago.id, 'Error');
      await expect(service.anular(pago.id, 'Otra vez')).rejects.toMatchObject({ statusCode: 409 });
    });
  });

  describe('actualizar', () => {
    it('corrige método de pago y monto', async () => {
      const pago = await registrar();
      const actualizado = await service.actualizar(pago.id, { metodo_pago: 'TRANSFERENCIA', monto: 35000 });
      expect(actualizado).toMatchObject({ metodo_pago: 'TRANSFERENCIA', monto: 35000 });
    });

    it('rechaza con 400 si no hay campos para actualizar', async () => {
      const pago = await registrar();
      await expect(service.actualizar(pago.id, {})).rejects.toMatchObject({ statusCode: 400 });
    });

    it('rechaza con 409 editar un pago anulado', async () => {
      const pago = await registrar();
      await service.anular(pago.id, 'Error');
      await expect(service.actualizar(pago.id, { monto: 1000 })).rejects.toMatchObject({ statusCode: 409 });
    });
  });

  describe('404 para IDs inexistentes', () => {
    it('getById, actualizar y anular lanzan 404', async () => {
      await expect(service.getById('999')).rejects.toMatchObject({ statusCode: 404 });
      await expect(service.actualizar('999', { monto: 1000 })).rejects.toMatchObject({ statusCode: 404 });
      await expect(service.anular('999')).rejects.toMatchObject({ statusCode: 404 });
    });
  });

  describe('resumen', () => {
    it('suma solo los cobros no anulados, en total y por método', async () => {
      await registrar({ monto: 10000 });
      const transferencia = await registrar({ monto: 20000, metodo_pago: 'TRANSFERENCIA' });
      await registrar({ monto: 5000, metodo_pago: 'MERCADO_PAGO' });
      const anulado = await registrar({ monto: 99999 });
      await service.anular(anulado.id, 'Error');

      const resumen = await service.resumen();

      expect(resumen).toEqual({
        cantidad: 3,
        monto_total: 35000,
        por_metodo: { EFECTIVO: 10000, TRANSFERENCIA: 20000, MERCADO_PAGO: 5000 },
      });
      expect(transferencia.numero_comprobante).toBe('TF-2026-0002');
    });

    it('respeta los filtros del listado', async () => {
      await registrar({ monto: 10000 });
      await registrar({ monto: 20000, metodo_pago: 'TRANSFERENCIA' });

      const resumen = await service.resumen({ metodo_pago: 'TRANSFERENCIA' });

      expect(resumen.monto_total).toBe(20000);
      expect(resumen.cantidad).toBe(1);
    });
  });
});
