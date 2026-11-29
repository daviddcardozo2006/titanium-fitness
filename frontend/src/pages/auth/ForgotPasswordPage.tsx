import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2, MailCheck } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { z } from 'zod';
import { postData } from '../../api/httpClient';
import type { ApiError } from '../../types/api.types';
import { AuthCard } from './AuthCard';

const schema = z.object({ email: z.email('Ingresá un email válido') });
type FormValues = z.infer<typeof schema>;

export const ForgotPasswordPage = () => {
  const [sentMessage, setSentMessage] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  const onSubmit = async (values: FormValues) => {
    try {
      const { msg } = await postData<null>('/auth/forgot-password', values);
      setSentMessage(msg);
    } catch (error) {
      toast.error((error as ApiError).msg);
    }
  };

  return (
    <AuthCard title="Recuperar contraseña" subtitle="Te enviamos las instrucciones por email (simulado)">
      {sentMessage ? (
        <div className="flex items-start gap-3 rounded-md bg-emerald-50 p-4 text-sm text-emerald-800">
          <MailCheck className="h-5 w-5 shrink-0" /> {sentMessage}
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <div>
            <label htmlFor="email" className="label">
              Email
            </label>
            <input id="email" type="email" autoComplete="email" className="input" {...register('email')} />
            {errors.email && <p className="field-error">{errors.email.message}</p>}
          </div>
          <button type="submit" className="btn-primary w-full" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />} Enviar instrucciones
          </button>
        </form>
      )}
      <p className="text-center text-sm">
        <Link to="/login" className="text-orange-700 hover:underline">
          Volver al inicio de sesión
        </Link>
      </p>
    </AuthCard>
  );
};
