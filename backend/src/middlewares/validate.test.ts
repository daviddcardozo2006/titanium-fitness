import { Request, Response } from 'express';
import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { AppError } from './errorHandler';
import { validateBody } from './validate';

const schema = z.object({
  monto: z.number().positive(),
  metodo_pago: z.enum(['EFECTIVO', 'TRANSFERENCIA']),
  observacion: z.string().trim().optional(),
});

const run = (body: unknown) => {
  const req = { body } as Request;
  const next = vi.fn();
  validateBody(schema)(req, {} as Response, next);
  return { req, next };
};

describe('validateBody', () => {
  it('deja pasar un body válido y lo reemplaza por los datos parseados', () => {
    const { req, next } = run({ monto: 15000, metodo_pago: 'EFECTIVO', observacion: '  ok  ', extra: 1 });

    expect(next).toHaveBeenCalledOnce();
    expect(req.body).toEqual({ monto: 15000, metodo_pago: 'EFECTIVO', observacion: 'ok' });
  });

  it('rechaza un body inválido con AppError 400 que nombra cada campo', () => {
    let error: unknown;
    try {
      run({ monto: -5 });
    } catch (err) {
      error = err;
    }

    expect(error).toBeInstanceOf(AppError);
    expect((error as AppError).statusCode).toBe(400);
    expect((error as AppError).message).toMatch(/^Datos inválidos: /);
    expect((error as AppError).message).toContain('monto');
    expect((error as AppError).message).toContain('metodo_pago');
  });

  it('rechaza un body ausente', () => {
    expect(() => run(undefined)).toThrow(AppError);
  });
});
