import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { UserRole } from '../interfaces/common.interface';

export interface TokenPayload {
  sub: string;
  rol: UserRole;
  nombre: string;
  email: string;
}

export const signToken = (payload: TokenPayload): string =>
  jwt.sign(payload, env.jwtSecret, { expiresIn: env.jwtExpiresIn });

/** Devuelve el payload o null si el token es inválido o está vencido. */
export const verifyToken = (token: string): TokenPayload | null => {
  try {
    const decoded = jwt.verify(token, env.jwtSecret);
    return typeof decoded === 'object' && decoded.sub ? (decoded as TokenPayload) : null;
  } catch {
    return null;
  }
};
