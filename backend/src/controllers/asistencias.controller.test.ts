import { Response } from 'express';
import { beforeEach, describe, expect, it } from 'vitest';
import { actualizarAsistenciaSchema, checkInSchema } from '../interfaces/asistencias.interface';
import { AuthenticatedRequest } from '../middlewares/auth.middleware';
import { AppError } from '../middlewares/errorHandler';
import { validateBody } from '../middlewares/validate';
import { buildSociosMock } from '../mocks/socios.mock';
import { AsistenciasRepository, SociosCuotaAdapter } from '../repositories/asistencias.repository';
import { SociosRepository } from '../repositories/socios.repository';
import { AsistenciasService } from '../services/asistencias.service';
import { AsistenciasController } from './asistencias.controller';

/** Respuesta de Express mínima: guarda el código y el JSON enviados. */
const fakeRes = () => {
  const res = { statusCode: 0, body: undefined as unknown };
  const api = {
    status(code: number) {
      res.statusCode = code;
      return api;
    },
    json(body: unknown) {
      res.body = body;
      return api;
    },
  };
  return { res, api: api as unknown as Response };
};

const sesion = (name: string, role: 'ADMIN' | 'STAFF' = 'STAFF') => ({ id: 'u1', role, email: 'x@titanium.com', name });

/** Corre el middleware de validación (como en la ruta) y después el handler del controller. */
const ejecutar = async (
  schema: Parameters<typeof validateBody>[0],
  handler: (req: AuthenticatedRequest, res: Response) => Promise<void>,
  req: Partial<AuthenticatedRequest>,
) => {
  const { res, api } = fakeRes();
  validateBody(schema)(req as AuthenticatedRequest, api, () => undefined);
  await handler(req as AuthenticatedRequest, api);
  return res as { statusCode: number; body: { data: Record<string, unknown> } };
};

describe('AsistenciasController', () => {
  let controller: AsistenciasController;

  beforeEach(() => {
    const ahora = new Date('2026-11-30T15:00:00-03:00');
    const padron = new SociosRepository(buildSociosMock(ahora), () => ahora);
    const service = new AsistenciasService(new AsistenciasRepository([]), new SociosCuotaAdapter(padron), () => ahora);
    controller = new AsistenciasController(service);
  });

  it('registra el check-in a nombre del profesor de la sesión, aunque el body diga otro', async () => {
    const res = await ejecutar(checkInSchema, controller.create, {
      body: { dni: '30123456', registrado_por: 'Fer' },
      sessionUser: sesion('Lauti'),
    });

    expect(res.statusCode).toBe(201);
    expect(res.body.data).toMatchObject({ socio_dni: '30123456', registrado_por: 'Lauti', metodo_validacion: 'DNI' });
  });

  it('responde 401 si la sesión no corresponde a un profesor', async () => {
    await expect(
      ejecutar(checkInSchema, controller.create, { body: { dni: '30123456' }, sessionUser: sesion('Pedro') }),
    ).rejects.toMatchObject({ statusCode: 401 });
  });

  it('la corrección manual no cambia quién registró el ingreso', async () => {
    const creado = await ejecutar(checkInSchema, controller.create, {
      body: { dni: '30123456' },
      sessionUser: sesion('Ale'),
    });

    const editado = await ejecutar(actualizarAsistenciaSchema, controller.update, {
      params: { id: String(creado.body.data.id) },
      body: { registrado_por: 'Fer', observacion: 'Corrección manual' },
      sessionUser: sesion('Fer', 'ADMIN'),
    });

    expect(editado.body.data).toMatchObject({ registrado_por: 'Ale', observacion: 'Corrección manual' });
  });
});

describe('Validación de los bodies con zod', () => {
  const validar = (schema: Parameters<typeof validateBody>[0], body: unknown) => {
    const req = { body } as AuthenticatedRequest;
    validateBody(schema)(req, {} as Response, () => undefined);
    return req.body as Record<string, unknown>;
  };

  it('check-in: exige el DNI y toma DNI como método por defecto', () => {
    expect(() => validar(checkInSchema, {})).toThrow(AppError);
    expect(validar(checkInSchema, { dni: '30.123.456' })).toEqual({ dni: '30.123.456', metodo_validacion: 'DNI' });
  });

  it('check-in: rechaza un método de validación desconocido con 400', () => {
    try {
      validar(checkInSchema, { dni: '30123456', metodo_validacion: 'HUELLA' });
      expect.unreachable();
    } catch (error) {
      expect(error).toMatchObject({ statusCode: 400 });
      expect((error as AppError).message).toContain('metodo_validacion');
    }
  });

  it('corrección: descarta registrado_por y rechaza un estado inválido', () => {
    expect(validar(actualizarAsistenciaSchema, { registrado_por: 'Fer', metodo_validacion: 'QR' })).toEqual({
      metodo_validacion: 'QR',
    });
    expect(() => validar(actualizarAsistenciaSchema, { estado_cuota_al_ingresar: 'OTRO' })).toThrow(AppError);
  });
});
