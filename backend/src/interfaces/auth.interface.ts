import { z } from 'zod';
import { UserRole } from './common.interface';

/** Interfaz de lectura completa (equivale a los Attributes del modelo Sequelize). */
export interface UsuarioAttributes {
  id: string;
  nombre: string;
  email: string;
  password_hash: string;
  rol: UserRole;
  /** Solo para rol SOCIO: socio vinculado a la cuenta. */
  socio_id: string | null;
  created_at: string;
}

export interface UsuarioCreationAttributes extends Omit<UsuarioAttributes, 'id' | 'created_at'> {
  id?: string;
  created_at?: string;
}

/** DTO de respuesta: nunca expone password_hash. */
export type UsuarioPublico = Omit<UsuarioAttributes, 'password_hash'>;

export interface LoginResult {
  token: string;
  user: UsuarioPublico;
}

export const loginSchema = z.object({
  email: z.email().trim().toLowerCase(),
  password: z.string().min(1),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const registerSchema = z.object({
  nombre: z.string().trim().min(2),
  email: z.email().trim().toLowerCase(),
  password: z.string().min(8),
});
export type RegisterInput = z.infer<typeof registerSchema>;

export const forgotPasswordSchema = z.object({
  email: z.email().trim().toLowerCase(),
});

export interface IAuthRepository {
  findByEmail(email: string): Promise<UsuarioAttributes | null>;
  findById(id: string): Promise<UsuarioAttributes | null>;
  create(data: UsuarioCreationAttributes): Promise<UsuarioAttributes>;
}
