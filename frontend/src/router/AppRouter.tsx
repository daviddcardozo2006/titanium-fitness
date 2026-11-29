import { Route, Routes } from 'react-router-dom';
import { AsistenciaDetailPage } from '../features/asistencias/AsistenciaDetailPage';
import { AsistenciasListPage } from '../features/asistencias/AsistenciasListPage';
import { CheckInPage } from '../features/asistencias/CheckInPage';
import { PagoDetailPage } from '../features/pagos/PagoDetailPage';
import { PagoFormPage } from '../features/pagos/PagoFormPage';
import { PagosListPage } from '../features/pagos/PagosListPage';
import { SocioDetailPage } from '../features/socios/SocioDetailPage';
import { SocioFormPage } from '../features/socios/SocioFormPage';
import { SociosListPage } from '../features/socios/SociosListPage';
import { MainLayout } from '../layouts/MainLayout';
import { ForgotPasswordPage } from '../pages/auth/ForgotPasswordPage';
import { LoginPage } from '../pages/auth/LoginPage';
import { RegisterPage } from '../pages/auth/RegisterPage';
import { DashboardPage } from '../pages/dashboard/DashboardPage';
import { NotFoundPage } from '../pages/NotFoundPage';
import { PortalSocioPage } from '../pages/portal-socio/PortalSocioPage';
import { ProfilePage } from '../pages/profile/ProfilePage';
import { PublicOnly, RequireAuth } from './RequireAuth';

/**
 * Todas las rutas del sistema. Cada integrante trabaja dentro de su carpeta features/<entidad>/
 * reemplazando el contenido de sus páginas, sin modificar este archivo.
 */
export const AppRouter = () => (
  <Routes>
    <Route element={<PublicOnly />}>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
    </Route>

    <Route element={<RequireAuth />}>
      <Route element={<MainLayout />}>
        <Route path="/perfil" element={<ProfilePage />} />

        <Route element={<RequireAuth roles={['SOCIO']} />}>
          <Route path="/portal-socio" element={<PortalSocioPage />} />
        </Route>

        <Route element={<RequireAuth roles={['ADMIN', 'STAFF']} />}>
          <Route path="/" element={<DashboardPage />} />

          <Route path="/socios" element={<SociosListPage />} />
          <Route path="/socios/nuevo" element={<SocioFormPage />} />
          <Route path="/socios/:id" element={<SocioDetailPage />} />

          <Route path="/pagos" element={<PagosListPage />} />
          <Route path="/pagos/nuevo" element={<PagoFormPage />} />
          <Route path="/pagos/:id" element={<PagoDetailPage />} />

          <Route path="/asistencias" element={<AsistenciasListPage />} />
          <Route path="/asistencias/checkin" element={<CheckInPage />} />
          <Route path="/asistencias/:id" element={<AsistenciaDetailPage />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Route>
  </Routes>
);
