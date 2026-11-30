import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import type { UserRole } from '../types/api.types';
import { homeForRole } from './homeForRole';

/** Rutas protegidas: sin sesión va al login; con un rol no permitido vuelve a su inicio. */
export const RequireAuth = ({ roles }: { roles?: UserRole[] }) => {
  const { user } = useAuth();
  const location = useLocation();

  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (roles && !roles.includes(user.rol)) return <Navigate to={homeForRole(user.rol)} replace />;

  return <Outlet />;
};

/** Rutas públicas (login, registro): con sesión activa no tiene sentido mostrarlas. */
export const PublicOnly = () => {
  const { user } = useAuth();
  return user ? <Navigate to={homeForRole(user.rol)} replace /> : <Outlet />;
};
