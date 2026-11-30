import { beforeEach, describe, expect, it } from 'vitest';
import { usuariosMock } from '../mocks/auth.mock';
import { AuthRepository } from '../repositories/auth.repository';
import { verifyToken } from '../utils/jwt';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;

  beforeEach(() => {
    service = new AuthService(new AuthRepository(usuariosMock));
  });

  describe('login', () => {
    it('devuelve un token válido y el usuario sin password_hash', async () => {
      const { token, user } = await service.login({ email: 'fer@titanium.com', password: 'Admin123!' });

      expect(user).toEqual({
        id: '1',
        nombre: 'Fer',
        email: 'fer@titanium.com',
        rol: 'ADMIN',
        socio_id: null,
        created_at: expect.any(String),
      });
      expect(user).not.toHaveProperty('password_hash');
      expect(verifyToken(token)).toMatchObject({ sub: '1', rol: 'ADMIN', nombre: 'Fer' });
    });

    it('ignora mayúsculas y espacios en el email', async () => {
      const { user } = await service.login({ email: '  LAUTI@titanium.com ', password: 'Staff123!' });
      expect(user.rol).toBe('STAFF');
    });

    it('rechaza con 401 una contraseña incorrecta', async () => {
      await expect(
        service.login({ email: 'fer@titanium.com', password: 'otra' }),
      ).rejects.toMatchObject({ statusCode: 401 });
    });

    it('rechaza con 401 un email inexistente, con el mismo mensaje', async () => {
      await expect(
        service.login({ email: 'nadie@titanium.com', password: 'Admin123!' }),
      ).rejects.toMatchObject({ statusCode: 401, message: 'Email o contraseña incorrectos' });
    });
  });

  describe('register', () => {
    it('crea una cuenta SOCIO que puede iniciar sesión', async () => {
      const user = await service.register({ nombre: 'Ana Paz', email: 'ana@mail.com', password: 'Segura123' });

      expect(user).toMatchObject({ id: '5', rol: 'SOCIO', email: 'ana@mail.com' });
      expect(user).not.toHaveProperty('password_hash');
      await expect(service.login({ email: 'ana@mail.com', password: 'Segura123' })).resolves.toBeDefined();
    });

    it('rechaza con 409 un email ya registrado', async () => {
      await expect(
        service.register({ nombre: 'Otro', email: 'fer@titanium.com', password: 'Segura123' }),
      ).rejects.toMatchObject({ statusCode: 409 });
    });
  });

  describe('me', () => {
    it('devuelve el usuario sin password_hash', async () => {
      const user = await service.me('4');
      expect(user).toMatchObject({ rol: 'SOCIO', socio_id: '1' });
      expect(user).not.toHaveProperty('password_hash');
    });

    it('lanza 404 si el usuario no existe', async () => {
      await expect(service.me('999')).rejects.toMatchObject({ statusCode: 404 });
    });
  });
});
