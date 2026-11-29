import { UsuarioAttributes } from '../interfaces/auth.interface';
import { hashPassword } from '../utils/password';

const CREATED_AT = '2026-11-01T12:00:00.000Z';

/** Usuarios de prueba de la plantilla de entrega. Las contraseñas se guardan hasheadas. */
export const usuariosMock: UsuarioAttributes[] = [
  {
    id: '1',
    nombre: 'Fer',
    email: 'fer@titanium.com',
    password_hash: hashPassword('Admin123!'),
    rol: 'ADMIN',
    socio_id: null,
    created_at: CREATED_AT,
  },
  {
    id: '2',
    nombre: 'Lauti',
    email: 'lauti@titanium.com',
    password_hash: hashPassword('Staff123!'),
    rol: 'STAFF',
    socio_id: null,
    created_at: CREATED_AT,
  },
  {
    id: '3',
    nombre: 'Ale',
    email: 'ale@titanium.com',
    password_hash: hashPassword('Staff123!'),
    rol: 'STAFF',
    socio_id: null,
    created_at: CREATED_AT,
  },
  {
    id: '4',
    nombre: 'Martín Gómez',
    email: 'socio@titanium.com',
    password_hash: hashPassword('Socio123!'),
    rol: 'SOCIO',
    socio_id: '1',
    created_at: CREATED_AT,
  },
];
