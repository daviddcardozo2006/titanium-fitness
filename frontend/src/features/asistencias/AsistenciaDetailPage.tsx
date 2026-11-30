import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, Pencil, Trash2, UserRound } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { z } from 'zod';
import { PageHeader } from '../../components/common/PageHeader';
import { ErrorState, LoadingState } from '../../components/common/QueryState';
import { StatusBadge } from '../../components/common/StatusBadge';
import { useAuth } from '../../context/useAuth';
import type { ApiError } from '../../types/api.types';
import { asistenciasApi } from './asistencias.api';
import { formatFechaHora } from './asistencias.format';
import { ESTADO_INGRESO_LABEL, ESTADOS_INGRESO, METODO_LABEL, METODOS_VALIDACION, type Asistencia } from './asistencias.types';

const correccionSchema = z.object({
  estado_cuota_al_ingresar: z.enum(['HABILITADO', 'EN_GRACIA', 'DENEGADO']),
  metodo_validacion: z.enum(['DNI', 'QR']),
  observacion: z.string().trim().max(200, 'Máximo 200 caracteres'),
});
type CorreccionValues = z.infer<typeof correccionSchema>;

const Dato = ({ label, children }: { label: string; children: ReactNode }) => (
  <div>
    <dt className="text-xs uppercase tracking-wide text-slate-500">{label}</dt>
    <dd className="mt-0.5 font-medium text-slate-900">{children}</dd>
  </div>
);

const invalidar = (queryClient: ReturnType<typeof useQueryClient>) => {
  queryClient.invalidateQueries({ queryKey: ['asistencias'] });
  queryClient.invalidateQueries({ queryKey: ['dashboard'] });
};

const CorreccionForm = ({ asistencia, onDone }: { asistencia: Asistencia; onDone: () => void }) => {
  const queryClient = useQueryClient();
  const {
    register,
    handleSubmit,
    formState: { errors, isDirty },
  } = useForm<CorreccionValues>({
    resolver: zodResolver(correccionSchema),
    defaultValues: {
      estado_cuota_al_ingresar: asistencia.estado_cuota_al_ingresar,
      metodo_validacion: asistencia.metodo_validacion,
      observacion: asistencia.observacion ?? '',
    },
  });

  const mutation = useMutation({
    mutationFn: (values: CorreccionValues) =>
      asistenciasApi.corregir(asistencia.id, { ...values, observacion: values.observacion || null }),
    onSuccess: ({ msg }) => {
      toast.success(msg);
      invalidar(queryClient);
      onDone();
    },
    onError: (error: ApiError) => toast.error(error.msg),
  });

  return (
    <form onSubmit={handleSubmit((values) => mutation.mutate(values))} className="card space-y-4" noValidate>
      <div>
        <h2 className="text-lg font-semibold text-slate-900">Corregir registro</h2>
        <p className="text-sm text-slate-600">Para errores de carga. El profesor que registró el ingreso no se modifica.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="estado_cuota_al_ingresar" className="label">
            Resultado
          </label>
          <select id="estado_cuota_al_ingresar" className="input" {...register('estado_cuota_al_ingresar')}>
            {ESTADOS_INGRESO.map((estado) => (
              <option key={estado} value={estado}>
                {ESTADO_INGRESO_LABEL[estado]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="metodo_validacion" className="label">
            Método de validación
          </label>
          <select id="metodo_validacion" className="input" {...register('metodo_validacion')}>
            {METODOS_VALIDACION.map((metodo) => (
              <option key={metodo} value={metodo}>
                {METODO_LABEL[metodo]}
              </option>
            ))}
          </select>
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="observacion" className="label">
            Observación
          </label>
          <textarea id="observacion" rows={2} className="input" {...register('observacion')} />
          {errors.observacion && <p className="field-error">{errors.observacion.message}</p>}
        </div>
      </div>
      <div className="flex gap-2">
        <button type="submit" className="btn-primary" disabled={mutation.isPending || !isDirty}>
          {mutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />} Guardar cambios
        </button>
        <button type="button" className="btn-secondary" onClick={onDone}>
          Cancelar
        </button>
      </div>
    </form>
  );
};

const EliminarConfirm = ({ asistencia, onCancel }: { asistencia: Asistencia; onCancel: () => void }) => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const mutation = useMutation({
    mutationFn: () => asistenciasApi.eliminar(asistencia.id),
    onSuccess: ({ msg }) => {
      toast.success(msg);
      invalidar(queryClient);
      navigate('/asistencias');
    },
    onError: (error: ApiError) => toast.error(error.msg),
  });

  return (
    <section className="card space-y-4 border-red-200 bg-red-50/40">
      <div>
        <h2 className="text-lg font-semibold text-red-800">Eliminar registro</h2>
        <p className="text-sm text-slate-600">
          Se borra el ingreso de {asistencia.socio_nombre} del {formatFechaHora(asistencia.fecha_hora_ingreso)}. Esta acción no
          se puede deshacer.
        </p>
      </div>
      <div className="flex gap-2">
        <button type="button" className="btn-danger" disabled={mutation.isPending} onClick={() => mutation.mutate()}>
          {mutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />} Confirmar eliminación
        </button>
        <button type="button" className="btn-secondary" onClick={onCancel}>
          Cancelar
        </button>
      </div>
    </section>
  );
};

export const AsistenciaDetailPage = () => {
  const { id = '' } = useParams();
  const { user } = useAuth();
  const [mode, setMode] = useState<'ver' | 'editar' | 'eliminar'>('ver');

  const query = useQuery({ queryKey: ['asistencias', 'detail', id], queryFn: () => asistenciasApi.get(id) });

  const backTo = { to: '/asistencias', label: 'Volver a asistencias' };

  if (query.isLoading) return <LoadingState />;
  if (query.isError || !query.data)
    return (
      <>
        <PageHeader title="Detalle del ingreso" backTo={backTo} />
        <ErrorState error={query.error} onRetry={() => query.refetch()} />
      </>
    );

  const asistencia = query.data.data;

  return (
    <>
      <PageHeader
        title={`Ingreso de ${asistencia.socio_nombre}`}
        description={formatFechaHora(asistencia.fecha_hora_ingreso)}
        backTo={backTo}
        actions={
          mode === 'ver' && (
            <>
              <Link to={`/socios/${asistencia.socio_id}`} className="btn-secondary">
                <UserRound className="h-4 w-4" /> Ver socio
              </Link>
              <button type="button" className="btn-secondary" onClick={() => setMode('editar')}>
                <Pencil className="h-4 w-4" /> Editar
              </button>
              {user?.rol === 'ADMIN' && (
                <button type="button" className="btn-danger" onClick={() => setMode('eliminar')}>
                  <Trash2 className="h-4 w-4" /> Eliminar
                </button>
              )}
            </>
          )
        }
      />

      <div className="space-y-6">
        <section className="card">
          <div className="mb-4">
            <StatusBadge
              status={asistencia.estado_cuota_al_ingresar}
              label={ESTADO_INGRESO_LABEL[asistencia.estado_cuota_al_ingresar]}
            />
          </div>
          <dl className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <Dato label="Socio">{asistencia.socio_nombre}</Dato>
            <Dato label="DNI">{asistencia.socio_dni}</Dato>
            <Dato label="Fecha y hora">{formatFechaHora(asistencia.fecha_hora_ingreso)}</Dato>
            <Dato label="Método de validación">{METODO_LABEL[asistencia.metodo_validacion]}</Dato>
            <Dato label="Registrado por">{asistencia.registrado_por}</Dato>
            <Dato label="Observación">{asistencia.observacion ?? '—'}</Dato>
          </dl>
        </section>

        {mode === 'editar' && <CorreccionForm asistencia={asistencia} onDone={() => setMode('ver')} />}
        {mode === 'eliminar' && <EliminarConfirm asistencia={asistencia} onCancel={() => setMode('ver')} />}
      </div>
    </>
  );
};
