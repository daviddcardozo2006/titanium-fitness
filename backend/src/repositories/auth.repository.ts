import {
  IAuthRepository,
  UsuarioAttributes,
  UsuarioCreationAttributes,
} from '../interfaces/auth.interface';
import { usuariosMock } from '../mocks/auth.mock';

/** Implementación en memoria. En la entrega final se reemplaza por SequelizeAuthRepository. */
export class AuthRepository implements IAuthRepository {
  private items: UsuarioAttributes[];

  constructor(initialData: UsuarioAttributes[] = usuariosMock) {
    this.items = initialData.map((item) => ({ ...item }));
  }

  async findByEmail(email: string): Promise<UsuarioAttributes | null> {
    const found = this.items.find((item) => item.email === email.trim().toLowerCase());
    return found ? { ...found } : null;
  }

  async findById(id: string): Promise<UsuarioAttributes | null> {
    const found = this.items.find((item) => item.id === id);
    return found ? { ...found } : null;
  }

  async create(data: UsuarioCreationAttributes): Promise<UsuarioAttributes> {
    const maxId = this.items.reduce((max, item) => Math.max(max, Number(item.id) || 0), 0);
    const created: UsuarioAttributes = {
      ...data,
      id: data.id ?? String(maxId + 1),
      created_at: data.created_at ?? new Date().toISOString(),
    };
    this.items.push(created);
    return { ...created };
  }
}
