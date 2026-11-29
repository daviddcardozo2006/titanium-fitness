import { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { AppError } from './errorHandler';

z.config(z.locales.es());

const describirErrores = (error: z.ZodError): string =>
  error.issues
    .map((issue) => (issue.path.length ? `${issue.path.join('.')}: ${issue.message}` : issue.message))
    .join('; ');

/**
 * Valida forma y tipos del body con un esquema zod y lo reemplaza por los datos parseados
 * (descarta campos desconocidos). Las reglas de negocio siguen en el service.
 */
export const validateBody =
  (schema: z.ZodType) =>
  (req: Request, _res: Response, next: NextFunction): void => {
    void _res;

    const result = schema.safeParse(req.body);
    if (!result.success) {
      throw new AppError(`Datos inválidos: ${describirErrores(result.error)}`, 400);
    }

    req.body = result.data;
    next();
  };
