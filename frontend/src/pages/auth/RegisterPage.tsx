import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { z } from 'zod';
import { postData } from '../../api/httpClient';
import type { ApiError, AuthUser } from '../../types/api.types';
import { AuthCard } from './AuthCard';

const schema = z
  .object({
    nombre: z.string().trim().min(2, 'Ingresá tu nombre y apellido'),
    email: z.email('Ingresá un email válido'),
    password: z.string().min(8, 'La contraseña debe tener al menos 8 caracteres'),
    confirm: z.string(),
  })
  .refine((values) => values.password === values.confirm, {
    path: ['confirm'],
    message: 'Las contraseñas no coinciden',
  });
type FormValues = z.infer<typeof schema>;

export const RegisterPage = () => {
  const navigate = useNavigate();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  const onSubmit = async ({ nombre, email, password }: FormValues) => {
    try {
      const { msg } = await postData<AuthUser>('/auth/register', { nombre, email, password });
      toast.success(`${msg}. Ya podés iniciar sesión.`);
      navigate('/login');
    } catch (error) {
      toast.error((error as ApiError).msg);
    }
  };

  return (
    <AuthCard title="Crear cuenta" subtitle="Registro de socio (simulado en el prototipo)">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        {(
          [
            ['nombre', 'Nombre y apellido', 'text', 'name'],
            ['email', 'Email', 'email', 'email'],
            ['password', 'Contraseña', 'password', 'new-password'],
            ['confirm', 'Repetir contraseña', 'password', 'new-password'],
          ] as const
        ).map(([name, label, type, autoComplete]) => (
          <div key={name}>
            <label htmlFor={name} className="label">
              {label}
            </label>
            <input id={name} type={type} autoComplete={autoComplete} className="input" {...register(name)} />
            {errors[name] && <p className="field-error">{errors[name]?.message}</p>}
          </div>
        ))}
        <button type="submit" className="btn-primary w-full" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />} Registrarme
        </button>
      </form>
      <p className="text-center text-sm">
        ¿Ya tenés cuenta?{' '}
        <Link to="/login" className="text-orange-700 hover:underline">
          Iniciá sesión
        </Link>
      </p>
    </AuthCard>
  );
};
