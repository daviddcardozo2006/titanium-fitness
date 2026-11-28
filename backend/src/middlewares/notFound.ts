import { Request, Response } from 'express';
import { sendError } from '../utils/apiResponse';

export const notFoundHandler = (req: Request, res: Response): Response => {
  return sendError(res, `Ruta no encontrada: ${req.method} ${req.originalUrl}`, 404);
};
