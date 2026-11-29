import type { UserRole } from '../types/api.types';

export const homeForRole = (role: UserRole): string => (role === 'SOCIO' ? '/portal-socio' : '/');
