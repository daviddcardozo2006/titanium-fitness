import { beforeEach, describe, expect, it } from 'vitest';
import { CrearSocioInput, IPlanesSociosPort } from '../interfaces/socios.interface';
import { sociosCuotaMock } from '../mocks/asistencias.mock';
import { buildSociosMock } from '../mocks/socios.mock';
import { SociosRepository } from '../repositories/socios.repository';
import { diasDesdeHoy } from '../utils/fechas';
import { SociosService } from './socios.service';

const DIA = 24 * 60 * 60 * 1000;

class FakePlanes implements IPlanesSociosPort {
  async findById(id: string) {
    return ['1', '2', '3', '4'].includes(id) ? { id, activo: true } : null;
  }
}

describe('SociosService', () => {
  let ahora: Date;
  let repository: SociosRepository;
  let service: SociosService;

  const nuevo = (extra: Partial<CrearSocioInput> = {}) =>
    service.crear({
      dni: '50111222',
      nombre: 'Ana',
      apellido: 'Prueba',
      apto_medico_vigente: true,
      plan_actual: '1',
      created_by: 'Lauti',
      ...extra,
    });

  beforeEach(() => {
    ahora = new Date('2026-11-30T15:00:00-03:00');
    const reloj = () => ahora;
    // Padrón armado con la misma fecha del reloj del test: los estados no dependen del día en que se corre.
    repository = new SociosRepository(buildSociosMock(ahora), reloj);
    service = new SociosService(repository, new FakePlanes(), reloj);
  });

  describe('padrón compartido', () => {
    it('usa los mismos 25 socios (ID, nombre completo, DNI, vencimiento y baja) que asistencias', () => {
      const socios = buildSociosMock(ahora);
      expect(socios).toHaveLength(25);
      for (const esperado of sociosCuotaMock) {
        const socio = socios.find((s) => s.id === esperado.id);
        expect(`${socio?.nombre} ${socio?.apellido}`).toBe(esperado.nombre);
        expect(socio).toMatchObject({
          dni: esperado.dni,
          fecha_vencimiento: diasDesdeHoy(esperado.diasParaVencer, ahora),
          activo: esperado.activo !== false,
        });
      }
    });
  });

  describe('listado y estado calculado', () => {
    it('calcula el estado de cada socio al leer, con la regla de los 5 días', async () => {
      const estados = Object.fromEntries((await repository.findAllMatching()).map((s) => [s.id, s.estado]));
      expect(estados['1']).toBe('ACTIVO');
      expect(estados['6']).toBe('POR_VENCER');
      expect(estados['15']).toBe('POR_VENCER');
      expect(estados['16']).toBe('MORA_GRACIA');
      expect(estados['18']).toBe('MORA_GRACIA');
      expect(estados['19']).toBe('VENCIDO');
      expect(estados['22']).toBe('INACTIVO');
    });

    it('informa los días que faltan para el vencimiento (negativo si ya venció)', async () => {
      expect((await service.getById('6')).dias_para_vencer).toBe(3);
      expect((await service.getById('17')).dias_para_vencer).toBe(-3);
    });

    it('el estado cambia con el paso de los días sin tocar los datos', async () => {
      expect((await service.getById('6')).estado).toBe('POR_VENCER');
      ahora = new Date(ahora.getTime() + 4 * DIA);
      expect((await service.getById('6')).estado).toBe('MORA_GRACIA');
    });

    it('filtra por estado y pagina con el formato unificado', async () => {
      const { data, meta } = await service.list({ estado: 'POR_VENCER', limit: 2 });
      expect(meta).toEqual({ total: 5, page: 1, limit: 2, totalPages: 3 });
      expect(data.every((s) => s.estado === 'POR_VENCER')).toBe(true);
    });

    it('filtra por apto médico vigente', async () => {
      const { data } = await service.list({ apto_medico_vigente: 'false', limit: 100 });
      expect(data.map((s) => s.id).sort()).toEqual(['11', '17', '21', '22', '5']);
    });

    it('busca por nombre, apellido o DNI', async () => {
      expect((await service.list({ search: 'gómez' })).data.map((s) => s.id)).toEqual(['1']);
      expect((await service.list({ search: 'martínez' })).data.map((s) => s.id)).toEqual(['6']);
      expect((await service.list({ search: '3123' })).data.map((s) => s.id)).toEqual(['2']);
    });

    it('ordena por días para vencer', async () => {
      const { data } = await service.list({ sortBy: 'dias_para_vencer', order: 'asc', limit: 1 });
      expect(data[0].id).toBe('22');
    });
  });

  describe('alta', () => {
    it('crea al socio con id, activo y VENCIDO hasta que se le cobre la primera cuota', async () => {
      const creado = await nuevo({ email: 'ana@gmail.com' });
      expect(creado).toMatchObject({
        id: '26',
        dni: '50111222',
        nombre: 'Ana',
        apellido: 'Prueba',
        email: 'ana@gmail.com',
        telefono: null,
        apto_medico_vigente: true,
        plan_actual: '1',
        activo: true,
        estado: 'VENCIDO',
        created_by: 'Lauti',
        created_at: ahora.toISOString(),
        updated_at: ahora.toISOString(),
      });
      expect((await service.list()).meta.total).toBe(26);
    });

    it('normaliza el DNI con puntos o espacios', async () => {
      expect((await nuevo({ dni: '50.111.222' })).dni).toBe('50111222');
    });

    it('lanza 400 si el DNI no tiene 7 u 8 dígitos', async () => {
      await expect(nuevo({ dni: '12ab' })).rejects.toMatchObject({ statusCode: 400 });
    });

    it('lanza 409 si el DNI ya pertenece a otro socio', async () => {
      await expect(nuevo({ dni: '30.123.456' })).rejects.toMatchObject({ statusCode: 409 });
    });

    it('lanza 404 si el plan no existe', async () => {
      await expect(nuevo({ plan_actual: '99' })).rejects.toMatchObject({ statusCode: 404 });
    });

    it('lanza 401 si no se puede identificar al profesor de la sesión', async () => {
      await expect(nuevo({ created_by: undefined })).rejects.toMatchObject({ statusCode: 401 });
    });

    it('no guarda ningún registro cuando falla una validación', async () => {
      await expect(nuevo({ dni: '30123456' })).rejects.toMatchObject({ statusCode: 409 });
      expect((await service.list()).meta.total).toBe(25);
    });
  });

  describe('consulta y edición', () => {
    it('getById lanza 404 si el socio no existe', async () => {
      await expect(service.getById('999')).rejects.toMatchObject({ statusCode: 404 });
    });

    it('actualiza solo los campos enviados y registra updated_at', async () => {
      ahora = new Date(ahora.getTime() + DIA);
      const editado = await service.actualizar('2', { telefono: '381-5550000', apto_medico_vigente: false });
      expect(editado).toMatchObject({
        id: '2',
        nombre: 'Lucía',
        apellido: 'Fernández',
        telefono: '381-5550000',
        apto_medico_vigente: false,
        updated_at: ahora.toISOString(),
      });
    });

    it('permite dejar el mismo DNI y rechaza con 409 el DNI de otro socio', async () => {
      await expect(service.actualizar('2', { dni: '31234567' })).resolves.toMatchObject({ dni: '31234567' });
      await expect(service.actualizar('2', { dni: '30123456' })).rejects.toMatchObject({ statusCode: 409 });
    });

    it('lanza 404 si cambia a un plan inexistente', async () => {
      await expect(service.actualizar('2', { plan_actual: '99' })).rejects.toMatchObject({ statusCode: 404 });
    });

    it('lanza 400 si no hay campos para actualizar', async () => {
      await expect(service.actualizar('2', {})).rejects.toMatchObject({ statusCode: 400 });
    });

    it('lanza 404 si el socio no existe', async () => {
      await expect(service.actualizar('999', { nombre: 'Nadie' })).rejects.toMatchObject({ statusCode: 404 });
    });
  });

  describe('baja lógica y reactivación', () => {
    it('la baja deja al socio INACTIVO pero no lo elimina del padrón', async () => {
      const baja = await service.darDeBaja('3');
      expect(baja).toMatchObject({ activo: false, estado: 'INACTIVO' });
      expect((await service.getById('3')).estado).toBe('INACTIVO');
      expect((await service.list()).meta.total).toBe(25);
    });

    it('lanza 409 si el socio ya estaba dado de baja', async () => {
      await expect(service.darDeBaja('22')).rejects.toMatchObject({ statusCode: 409 });
    });

    it('lanza 404 si el socio no existe', async () => {
      await expect(service.darDeBaja('999')).rejects.toMatchObject({ statusCode: 404 });
    });

    it('reactiva a un socio dado de baja con activo: true', async () => {
      const reactivado = await service.actualizar('22', { activo: true });
      expect(reactivado.activo).toBe(true);
      expect(reactivado.estado).toBe('VENCIDO');
    });
  });

  describe('portal del socio', () => {
    it('el socio consulta su propia ficha con el estado de cuota', async () => {
      const ficha = await service.getPropio('1', '1');
      expect(ficha).toMatchObject({ id: '1', nombre: 'Martín', apellido: 'Gómez', estado: 'ACTIVO' });
    });

    it('lanza 403 si intenta ver la ficha de otro socio', async () => {
      await expect(service.getPropio('2', '1')).rejects.toMatchObject({ statusCode: 403 });
    });

    it('lanza 403 si la cuenta no está vinculada a ningún socio', async () => {
      await expect(service.getPropio('1', null)).rejects.toMatchObject({ statusCode: 403 });
    });
  });

  describe('contrato con pagos (V4)', () => {
    it('extender el vencimiento pasa al socio de VENCIDO a ACTIVO', async () => {
      expect((await repository.findByDni('26678901'))?.estado).toBe('VENCIDO');
      await repository.actualizarVencimiento('19', '2026-12-30');
      expect((await repository.findByDni('26678901'))?.estado).toBe('ACTIVO');
    });
  });
});
