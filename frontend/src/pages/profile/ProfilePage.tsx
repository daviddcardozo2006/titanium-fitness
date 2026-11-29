import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { getData } from '../../api/httpClient';
import { PageHeader } from '../../components/common/PageHeader';
import { ErrorState, LoadingState } from '../../components/common/QueryState';
import type { AuthUser } from '../../types/api.types';

const ROLE_LABEL = { ADMIN: 'Administrador (Dueño)', STAFF: 'Operador / Staff', SOCIO: 'Socio' } as const;

const passwordSchema = z
  .object({
    actual: z.string().min(1, 'Ingresá tu contraseña actual'),
    nueva: z.string().min(8, 'Mínimo 8 caracteres'),
    confirmacion: z.string(),
  })
  .refine((values) => values.nueva === values.confirmacion, {
    path: ['confirmacion'],
    message: 'Las contraseñas no coinciden',
  });
type PasswordValues = z.infer<typeof passwordSchema>;

export const ProfilePage = () => {
  const me = useQuery({ queryKey: ['auth', 'me'], queryFn: () => getData<AuthUser>('/auth/me') });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<PasswordValues>({ resolver: zodResolver(passwordSchema) });

  const onChangePassword = () => {
    toast.success('Contraseña actualizada (simulado en el prototipo)');
    reset();
  };

  if (me.isLoading) return <LoadingState />;
  if (me.isError) return <ErrorState error={me.error} onRetry={() => me.refetch()} />;
  const user = me.data!.data;

  return (
    <>
      <PageHeader title="Mi perfil" />
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card">
          <h2 className="mb-4 text-lg font-semibold text-slate-900">Datos de la cuenta</h2>
          <dl className="grid grid-cols-3 gap-y-3 text-sm">
            <dt className="text-slate-500">Nombre</dt>
            <dd className="col-span-2 font-medium">{user.nombre}</dd>
            <dt className="text-slate-500">Email</dt>
            <dd className="col-span-2 font-medium">{user.email}</dd>
            <dt className="text-slate-500">Perfil</dt>
            <dd className="col-span-2 font-medium">{ROLE_LABEL[user.rol]}</dd>
            <dt className="text-slate-500">Alta</dt>
            <dd className="col-span-2 font-medium">{new Date(user.created_at).toLocaleDateString('es-AR')}</dd>
          </dl>
        </section>

        <section className="card">
          <h2 className="mb-4 text-lg font-semibold text-slate-900">Cambiar contraseña</h2>
          <form onSubmit={handleSubmit(onChangePassword)} className="space-y-4" noValidate>
            {(
              [
                ['actual', 'Contraseña actual', 'current-password'],
                ['nueva', 'Nueva contraseña', 'new-password'],
                ['confirmacion', 'Repetir nueva contraseña', 'new-password'],
              ] as const
            ).map(([name, label, autoComplete]) => (
              <div key={name}>
                <label htmlFor={name} className="label">
                  {label}
                </label>
                <input id={name} type="password" autoComplete={autoComplete} className="input" {...register(name)} />
                {errors[name] && <p className="field-error">{errors[name]?.message}</p>}
              </div>
            ))}
            <button type="submit" className="btn-primary">
              Guardar
            </button>
          </form>
        </section>
      </div>
    </>
  );
};
