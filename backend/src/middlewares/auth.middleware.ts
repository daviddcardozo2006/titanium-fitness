import { NextFunction, Request, Response } from 'express';
import { UserRole } from '../interfaces/common.interface';
import { verifyToken } from '../utils/jwt';
import { AppError } from './errorHandler';

export interface SessionUser {
  id: string;
  role: UserRole;
  email: string;
  name: string;
}

export interface AuthenticatedRequest extends Request {
  sessionUser?: SessionUser;
}

/**
 * Lee el JWT de "Authorization: Bearer <token>" y deja la sesión en req.sessionUser.
 * Sin token sigue de largo (las rutas públicas no lo necesitan); con token inválido o vencido responde 401.
 */
export const authMiddleware = (
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction,
): void => {
  void _res;

  const header = req.header('authorization');
  if (!header) {
    next();
    return;
  }

  const [scheme, token] = header.split(' ');
  const payload = scheme?.toLowerCase() === 'bearer' && token ? verifyToken(token) : null;
  if (!payload) {
    next(new AppError('Sesión inválida o vencida: volvé a iniciar sesión', 401));
    return;
  }

  req.sessionUser = { id: payload.sub, role: payload.rol, email: payload.email, name: payload.nombre };
  next();
};

export const requireRoles = (...allowedRoles: UserRole[]) => {
  return (req: AuthenticatedRequest, _res: Response, next: NextFunction): void => {
    void _res;

    const role = req.sessionUser?.role;

    if (!role) {
      next(new AppError('No autenticado: iniciá sesión', 401));
      return;
    }

    if (!allowedRoles.includes(role)) {
      next(new AppError('No tenés permisos para realizar esta acción', 403));
      return;
    }

    next();
  };
};
