import {
  CalendarCheck,
  CreditCard,
  Dumbbell,
  IdCard,
  LayoutDashboard,
  LogOut,
  Menu,
  UserRound,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react';
import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import type { UserRole } from '../types/api.types';

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  roles: UserRole[];
}

const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Inicio', icon: LayoutDashboard, roles: ['ADMIN', 'STAFF'] },
  { to: '/socios', label: 'Socios', icon: Users, roles: ['ADMIN', 'STAFF'] },
  { to: '/pagos', label: 'Pagos y Cuotas', icon: CreditCard, roles: ['ADMIN', 'STAFF'] },
  { to: '/asistencias', label: 'Asistencias y Acceso', icon: CalendarCheck, roles: ['ADMIN', 'STAFF'] },
  { to: '/portal-socio', label: 'Portal del Socio', icon: IdCard, roles: ['SOCIO'] },
  { to: '/perfil', label: 'Mi Perfil', icon: UserRound, roles: ['ADMIN', 'STAFF', 'SOCIO'] },
];

const ROLE_LABEL: Record<UserRole, string> = { ADMIN: 'Admin', STAFF: 'Staff', SOCIO: 'Socio' };

export const MainLayout = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  if (!user) return null;

  const items = NAV_ITEMS.filter((item) => item.roles.includes(user.rol));

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-slate-800 bg-slate-900 px-4 text-white">
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="rounded p-1 hover:bg-slate-800 md:hidden"
            onClick={() => setMenuOpen((open) => !open)}
            aria-label={menuOpen ? 'Cerrar menú' : 'Abrir menú'}
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
          <Link to="/" className="flex items-center gap-2 font-bold tracking-tight">
            <Dumbbell className="h-5 w-5 text-orange-500" /> Titanium Fitness
          </Link>
        </div>
        <div className="flex items-center gap-3 text-sm">
          <Link to="/perfil" className="hidden items-center gap-2 hover:text-orange-300 sm:flex">
            <UserRound className="h-4 w-4" />
            {user.nombre} <span className="text-slate-400">· {ROLE_LABEL[user.rol]}</span>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1 rounded px-2 py-1 hover:bg-slate-800"
          >
            <LogOut className="h-4 w-4" /> <span className="hidden sm:inline">Cerrar sesión</span>
          </button>
        </div>
      </header>

      <div className="flex flex-1">
        <aside
          className={`${menuOpen ? 'block' : 'hidden'} fixed inset-x-0 top-14 z-10 border-b border-slate-200 bg-white md:static md:block md:w-60 md:shrink-0 md:border-b-0 md:border-r`}
        >
          <nav className="flex flex-col gap-1 p-3">
            {items.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                onClick={() => setMenuOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium ${
                    isActive ? 'bg-orange-50 text-orange-700' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`
                }
              >
                <Icon className="h-4 w-4" /> {label}
              </NavLink>
            ))}
          </nav>
        </aside>

        <main className="min-w-0 flex-1 p-4 md:p-8">
          <Outlet />
        </main>
      </div>

      <footer className="border-t border-slate-200 bg-white px-4 py-3 text-center text-xs text-slate-500">
        Titanium Fitness · Prototipo V1.1 · David Cardozo, Naim Neman y Alejo Simos
      </footer>
    </div>
  );
};
