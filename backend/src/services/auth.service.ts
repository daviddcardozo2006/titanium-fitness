import {
  IAuthRepository,
  LoginInput,
  LoginResult,
  RegisterInput,
  UsuarioAttributes,
  UsuarioPublico,
} from '../interfaces/auth.interface';
import { AppError } from '../middlewares/errorHandler';
import { signToken } from '../utils/jwt';
import { hashPassword, verifyPassword } from '../utils/password';

/** DTO: saca los campos internos antes de responder. */
const toPublico = ({ password_hash, ...publico }: UsuarioAttributes): UsuarioPublico => {
  void password_hash;
  return publico;
};

export class AuthService {
  constructor(private readonly repository: IAuthRepository) {}

  async login({ email, password }: LoginInput): Promise<LoginResult> {
    const usuario = await this.repository.findByEmail(email.trim().toLowerCase());
    if (!usuario || !verifyPassword(password, usuario.password_hash)) {
      throw new AppError('Email o contraseña incorrectos', 401);
    }

    const token = signToken({ sub: usuario.id, rol: usuario.rol, nombre: usuario.nombre, email: usuario.email });
    return { token, user: toPublico(usuario) };
  }

  /** Registro simulado: crea una cuenta SOCIO en memoria. */
  async register({ nombre, email, password }: RegisterInput): Promise<UsuarioPublico> {
    const normalizado = email.trim().toLowerCase();
    if (await this.repository.findByEmail(normalizado)) {
      throw new AppError('Ya existe una cuenta con ese email', 409);
    }

    const creado = await this.repository.create({
      nombre: nombre.trim(),
      email: normalizado,
      password_hash: hashPassword(password),
      rol: 'SOCIO',
      socio_id: null,
    });
    return toPublico(creado);
  }

  async me(id: string): Promise<UsuarioPublico> {
    const usuario = await this.repository.findById(id);
    if (!usuario) throw new AppError('Usuario no encontrado', 404);
    return toPublico(usuario);
  }
}
