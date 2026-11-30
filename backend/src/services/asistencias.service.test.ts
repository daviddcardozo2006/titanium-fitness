import { beforeEach, describe, expect, it } from 'vitest';
import {
  CheckInInput,
  ICuotaSocioProvider,
  SocioCuotaInfo,
} from '../interfaces/asistencias.interface';
import { AsistenciasRepository } from '../repositories/asistencias.repository';
import { AsistenciasService } from './asistencias.service';

const HOY = '2026-11-27';
const MIN = 60 * 1000;

const addDays = (day: string, n: number): string =>
  new Date(Date.parse(day) + n * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

/** Proveedor de cuotas controlado por el test (vencimiento relativo a HOY). */
class FakeCuotaProvider implements ICuotaSocioProvider {
  private socios = new Map<string, SocioCuotaInfo>();

  add(dni: string, diasParaVencer: number, activo = true): void {
    this.socios.set(dni, {
      socio_id: dni,
      socio_nombre: `Socio ${dni}`,
      socio_dni: dni,
      fecha_vencimiento: addDays(HOY, diasParaVencer),
      activo,
    });
  }

  async findByDni(dni: string): Promise<SocioCuotaInfo | null> {
    return this.socios.get(dni) ?? null;
  }
}

describe('AsistenciasService', () => {
  let provider: FakeCuotaProvider;
  let service: AsistenciasService;
  let ahora: Date;

  const checkIn = (dni: string, extra: Partial<CheckInInput> = {}) =>
    service.checkIn({ dni, metodo_validacion: 'DNI', registrado_por: 'Lauti', ...extra });

  beforeEach(() => {
    provider = new FakeCuotaProvider();
    ahora = new Date('2026-11-27T20:00:00-03:00');
    // Repositorio en memoria vacío inyectado por constructor + reloj controlado por el test.
    service = new AsistenciasService(new AsistenciasRepository([]), provider, () => ahora);
  });

  describe('checkIn - estado de la cuota', () => {
    it('registra acceso HABILITADO cuando la cuota está al día', async () => {
      provider.add('30111222', 10);

      const result = await checkIn('30111222');

      expect(result.estado_cuota_al_ingresar).toBe('HABILITADO');
      expect(result.socio_dni).toBe('30111222');
      expect(result.registrado_por).toBe('Lauti');
      expect(result.id).toBe('1');

      const list = await service.list();
      expect(list.meta.total).toBe(1);
    });

    it('permite acceso EN_GRACIA cuando el atraso es menor o igual a 5 días', async () => {
      provider.add('30111222', -5);

      const result = await checkIn('30111222');

      expect(result.estado_cuota_al_ingresar).toBe('EN_GRACIA');
      expect(result.observacion).toContain('5 días');
    });

    it('devuelve DENEGADO si la cuota está vencida hace más de 5 días', async () => {
      provider.add('30111222', -6);

      const result = await checkIn('30111222');

      expect(result.estado_cuota_al_ingresar).toBe('DENEGADO');
      expect(result.observacion).toContain('6 días');
    });

    it('deniega a un socio inactivo aunque su cuota figure vigente', async () => {
      provider.add('30111222', 20, false);

      const result = await checkIn('30111222');

      expect(result.estado_cuota_al_ingresar).toBe('DENEGADO');
      expect(result.observacion).toBe('Socio inactivo');
    });

    it('advierte en la observación cuando la cuota vence en 5 días o menos', async () => {
      provider.add('30111222', 3);

      const result = await checkIn('30111222');

      expect(result.estado_cuota_al_ingresar).toBe('HABILITADO');
      expect(result.observacion).toBe('Cuota por vencer en 3 días');
    });

    it('usa el día calendario de Argentina (UTC-3) para evaluar el vencimiento', async () => {
      // 23:30 en Argentina del 27/11 ya es 28/11 en UTC: la cuota que vence hoy sigue vigente.
      ahora = new Date('2026-11-27T23:30:00-03:00');
      provider.add('30111222', 0);

      const result = await checkIn('30111222');

      expect(result.estado_cuota_al_ingresar).toBe('HABILITADO');
    });
  });

  describe('checkIn - Anti-Passback (45 minutos)', () => {
    it('devuelve DENEGADO si el mismo DNI ya ingresó hace menos de 45 minutos', async () => {
      provider.add('30111222', 10);
      await checkIn('30111222');

      ahora = new Date(ahora.getTime() + 20 * MIN);
      const second = await checkIn('30111222');

      expect(second.estado_cuota_al_ingresar).toBe('DENEGADO');
      expect(second.observacion).toBe('Doble ingreso detectado (Anti-Passback)');
    });

    it('vuelve a habilitar el ingreso pasados los 45 minutos', async () => {
      provider.add('30111222', 10);
      await checkIn('30111222');

      ahora = new Date(ahora.getTime() + 46 * MIN);
      const second = await checkIn('30111222');

      expect(second.estado_cuota_al_ingresar).toBe('HABILITADO');
    });

    it('un intento denegado no extiende la ventana del Anti-Passback', async () => {
      provider.add('30111222', 10);
      await checkIn('30111222'); // 20:00 habilitado

      ahora = new Date(ahora.getTime() + 30 * MIN);
      const blocked = await checkIn('30111222'); // 20:30 denegado
      expect(blocked.estado_cuota_al_ingresar).toBe('DENEGADO');

      ahora = new Date(ahora.getTime() + 20 * MIN);
      const third = await checkIn('30111222'); // 20:50 -> 50 min desde el ingreso válido
      expect(third.estado_cuota_al_ingresar).toBe('HABILITADO');
    });

    it('no confunde ingresos de DNIs distintos', async () => {
      provider.add('30111222', 10);
      provider.add('30999888', 10);
      await checkIn('30111222');

      const other = await checkIn('30999888');

      expect(other.estado_cuota_al_ingresar).toBe('HABILITADO');
    });
  });

  describe('checkIn - validaciones', () => {
    it('lanza 404 si el DNI no corresponde a ningún socio', async () => {
      await expect(checkIn('11111111')).rejects.toMatchObject({ statusCode: 404 });
    });

    it('lanza 400 si el DNI tiene un formato inválido', async () => {
      await expect(checkIn('abc')).rejects.toMatchObject({ statusCode: 400 });
    });

    it('acepta DNI con puntos y lo normaliza', async () => {
      provider.add('30111222', 10);

      const result = await checkIn('30.111.222');

      expect(result.socio_dni).toBe('30111222');
    });

    it('lanza 400 si el método de validación no es DNI ni QR', async () => {
      provider.add('30111222', 10);

      await expect(
        checkIn('30111222', { metodo_validacion: 'HUELLA' as never }),
      ).rejects.toMatchObject({ statusCode: 400 });
    });

    it('lanza 401 si no se puede identificar al profesor de la sesión', async () => {
      provider.add('30111222', 10);

      await expect(checkIn('30111222', { registrado_por: undefined })).rejects.toMatchObject({ statusCode: 401 });
      await expect(
        checkIn('30111222', { registrado_por: 'Pedro' as never }),
      ).rejects.toMatchObject({ statusCode: 401 });
    });

    it('no guarda ningún registro cuando falla una validación', async () => {
      await expect(checkIn('11111111')).rejects.toMatchObject({ statusCode: 404 });

      const list = await service.list();
      expect(list.meta.total).toBe(0);
    });
  });

  describe('consulta, edición y baja', () => {
    it('getById devuelve el registro existente', async () => {
      provider.add('30111222', 10);
      const created = await checkIn('30111222');

      const found = await service.getById(created.id);

      expect(found.socio_dni).toBe('30111222');
    });

    it('getById lanza 404 si el ID no existe', async () => {
      await expect(service.getById('999')).rejects.toMatchObject({ statusCode: 404 });
    });

    it('update modifica solo los campos permitidos', async () => {
      provider.add('30111222', 10);
      const created = await checkIn('30111222');

      const updated = await service.update(created.id, {
        observacion: 'Corrección manual',
        metodo_validacion: 'QR',
      });

      expect(updated.observacion).toBe('Corrección manual');
      expect(updated.metodo_validacion).toBe('QR');
      expect(updated.socio_dni).toBe('30111222');
    });

    it('update lanza 400 si el valor de un campo es inválido', async () => {
      provider.add('30111222', 10);
      const created = await checkIn('30111222');

      await expect(
        service.update(created.id, { estado_cuota_al_ingresar: 'OTRO' as never }),
      ).rejects.toMatchObject({ statusCode: 400 });
    });

    it('update lanza 400 si no hay ningún campo editable', async () => {
      provider.add('30111222', 10);
      const created = await checkIn('30111222');

      await expect(service.update(created.id, {})).rejects.toMatchObject({ statusCode: 400 });
    });

    it('update lanza 404 si el ID no existe', async () => {
      await expect(service.update('999', { observacion: 'x' })).rejects.toMatchObject({
        statusCode: 404,
      });
    });

    it('remove elimina el registro y luego getById da 404', async () => {
      provider.add('30111222', 10);
      const created = await checkIn('30111222');

      await service.remove(created.id);

      await expect(service.getById(created.id)).rejects.toMatchObject({ statusCode: 404 });
    });

    it('remove lanza 404 si el ID no existe', async () => {
      await expect(service.remove('999')).rejects.toMatchObject({ statusCode: 404 });
    });
  });
});
