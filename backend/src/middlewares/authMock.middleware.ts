import { NextFunction, Request, Response } from 'express';
import { UserRole } from '../interfaces/common.interface';
import { AppError } from './errorHandler';

export interface MockUserContext {
  role: UserRole;
  email?: string;
  name?: string;
}

export interface AuthenticatedRequest extends Request {
  mockUser?: MockUserContext;
}

const VALID_ROLES: UserRole[] = ['ADMIN', 'STAFF', 'SOCIO'];

export const authMockMiddleware = (
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction,
): void => {
  void _res;

  const roleHeader = req.header('x-mock-role')?.toUpperCase() as UserRole | undefined;
  const emailHeader = req.header('x-mock-email');
  const nameHeader = req.header('x-mock-name');

  if (roleHeader && VALID_ROLES.includes(roleHeader)) {
    req.mockUser = {
      role: roleHeader,
      email: emailHeader ?? undefined,
      name: nameHeader ?? undefined,
    };
  }

  next();
};

export const requireRoles = (...allowedRoles: UserRole[]) => {
  return (req: AuthenticatedRequest, _res: Response, next: NextFunction): void => {
    void _res;

    const role = req.mockUser?.role;

    if (!role) {
      next(new AppError('No autenticado: falta rol de sesión', 401));
      return;
    }

    if (!allowedRoles.includes(role)) {
      next(new AppError('No tenés permisos para realizar esta acción', 403));
      return;
    }

    next();
  };
};
