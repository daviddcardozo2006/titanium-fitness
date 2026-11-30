import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2, LogIn } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { z } from 'zod';
import { useAuth } from '../../context/useAuth';
import { homeForRole } from '../../router/homeForRole';
import type { ApiError } from '../../types/api.types';
import { AuthCard } from './AuthCard';

const schema = z.object({
  email: z.email('Ingresá un email válido'),
  password: z.string().min(1, 'Ingresá tu contraseña'),
});
type FormValues = z.infer<typeof schema>;

/** Accesos de demo: los mismos usuarios de la plantilla de entrega. */
const DEMO_USERS = [
  { label: 'Admin · Fer', email: 'fer@titanium.com', password: 'Admin123!' },
  { label: 'Staff · Lauti', email: 'lauti@titanium.com', password: 'Staff123!' },
  { label: 'Staff · Ale', email: 'ale@titanium.com', password: 'Staff123!' },
  { label: 'Socio', email: 'socio@titanium.com', password: 'Socio123!' },
];

export const LoginPage = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from;

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  const onSubmit = async ({ email, password }: FormValues) => {
    try {
      const user = await login(email, password);
      toast.success(`¡Hola, ${user.nombre}!`);
      navigate(from && user.rol !== 'SOCIO' ? from : homeForRole(user.rol), { replace: true });
    } catch (error) {
      toast.error((error as ApiError).msg);
    }
  };

  return (
    <AuthCard title="Iniciar sesión" subtitle="Backoffice y portal del socio">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <div>
          <label htmlFor="email" className="label">
            Email
          </label>
          <input id="email" type="email" autoComplete="email" className="input" {...register('email')} />
          {errors.email && <p className="field-error">{errors.email.message}</p>}
        </div>
        <div>
          <label htmlFor="password" className="label">
            Contraseña
          </label>
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            className="input"
            {...register('password')}
          />
          {errors.password && <p className="field-error">{errors.password.message}</p>}
        </div>
        <button type="submit" className="btn-primary w-full" disabled={isSubmitting}>
          {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogIn className="h-4 w-4" />}
          Ingresar
        </button>
      </form>

      <div className="flex justify-between text-sm">
        <Link to="/forgot-password" className="text-orange-700 hover:underline">
          ¿Olvidaste tu contraseña?
        </Link>
        <Link to="/register" className="text-orange-700 hover:underline">
          Crear cuenta
        </Link>
      </div>

      <div className="border-t border-slate-200 pt-4">
        <p className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-500">Accesos rápidos de demo</p>
        <div className="grid grid-cols-2 gap-2">
          {DEMO_USERS.map((demo) => (
            <button
              key={demo.email}
              type="button"
              className="btn-secondary text-xs"
              disabled={isSubmitting}
              onClick={() => onSubmit(demo)}
            >
              {demo.label}
            </button>
          ))}
        </div>
      </div>
    </AuthCard>
  );
};
