import { NextFunction, Request, Response } from 'express';
import { env } from '../config/env';
import { sendError } from '../utils/apiResponse';

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly isOperational: boolean;

  constructor(message: string, statusCode = 500, isOperational = true) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = isOperational;
    Object.setPrototypeOf(this, AppError.prototype);
  }
}

export const errorHandler = (
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction,
): Response => {
  void _req;
  void _next;

  if (err instanceof AppError) {
    return sendError(res, err.message, err.statusCode);
  }

  if (err instanceof SyntaxError && 'status' in err && (err as { status?: number }).status === 400) {
    return sendError(res, 'JSON inválido en el cuerpo de la solicitud', 400);
  }

  if (err.message.startsWith('Origen no permitido por CORS')) {
    return sendError(res, err.message, 403);
  }

  if (env.nodeEnv !== 'test') {
    console.error('[Unhandled Error]', err);
  }

  return sendError(res, 'Error interno del servidor', 500);
};
