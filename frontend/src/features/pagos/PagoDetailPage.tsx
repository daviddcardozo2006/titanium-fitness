import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Ban, Loader2, Pencil } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import { useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { z } from 'zod';
import { PageHeader } from '../../components/common/PageHeader';
import { ErrorState, LoadingState } from '../../components/common/QueryState';
import { StatusBadge } from '../../components/common/StatusBadge';
import { useAuth } from '../../context/useAuth';
import type { ApiError } from '../../types/api.types';
import { pagosApi } from './pagos.api';
import { formatDia, formatFechaHora, formatMonto } from './pagos.format';
import { METODO_LABEL, TURNO_LABEL, type MetodoPago, type Pago } from './pagos.types';

const editSchema = z.object({
  metodo_pago: z.enum(['EFECTIVO', 'TRANSFERENCIA', 'MERCADO_PAGO']),
  monto: z.number({ error: 'Ingresá un monto' }).positive('El monto debe ser mayor a 0'),
});
type EditValues = z.infer<typeof editSchema>;

const anularSchema = z.object({ motivo: z.string().trim().min(3, 'Indicá el motivo de la anulación') });
type AnularValues = z.infer<typeof anularSchema>;

const Dato = ({ label, children }: { label: string; children: ReactNode }) => (
  <div>
    <dt className="text-xs uppercase tracking-wide text-slate-500">{label}</dt>
    <dd className="mt-0.5 font-medium text-slate-900">{children}</dd>
  </div>
);

const EditForm = ({ pago, onDone }: { pago: Pago; onDone: () => void }) => {
  const queryClient = useQueryClient();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<EditValues>({
    resolver: zodResolver(editSchema),
    defaultValues: { metodo_pago: pago.metodo_pago, monto: pago.monto },
  });

  const mutation = useMutation({
    mutationFn: (values: EditValues) => pagosApi.actualizar(pago.id, values),
    onSuccess: ({ msg }) => {
      toast.success(msg);
      queryClient.invalidateQueries({ queryKey: ['pagos'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      onDone();
    },
    onError: (error: ApiError) => toast.error(error.msg),
  });

  return (
    <form onSubmit={handleSubmit((values) => mutation.mutate(values))} className="card space-y-4" noValidate>
      <h2 className="text-lg font-semibold text-slate-900">Editar cobro</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="metodo_pago" className="label">
            Método de pago
          </label>
          <select id="metodo_pago" className="input" {...register('metodo_pago')}>
            {(Object.keys(METODO_LABEL) as MetodoPago[]).map((metodo) => (
              <option key={metodo} value={metodo}>
                {METODO_LABEL[metodo]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="monto" className="label">
            Monto
          </label>
          <input id="monto" type="number" min={1} step={1} className="input" {...register('monto', { valueAsNumber: true })} />
          {errors.monto && <p className="field-error">{errors.monto.message}</p>}
        </div>
      </div>
      <div className="flex gap-2">
        <button type="submit" className="btn-primary" disabled={mutation.isPending}>
          {mutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />} Guardar cambios
        </button>
        <button type="button" className="btn-secondary" onClick={onDone}>
          Cancelar
        </button>
      </div>
    </form>
  );
};

const AnularForm = ({ pago, onDone }: { pago: Pago; onDone: () => void }) => {
  const queryClient = useQueryClient();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<AnularValues>({ resolver: zodResolver(anularSchema) });

  const mutation = useMutation({
    mutationFn: ({ motivo }: AnularValues) => pagosApi.anular(pago.id, motivo),
    onSuccess: ({ msg }) => {
      toast.success(msg);
      queryClient.invalidateQueries({ queryKey: ['pagos'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      onDone();
    },
    onError: (error: ApiError) => toast.error(error.msg),
  });

  return (
    <form
      onSubmit={handleSubmit((values) => mutation.mutate(values))}
      className="card space-y-4 border-red-200 bg-red-50/40"
      noValidate
    >
      <div>
        <h2 className="text-lg font-semibold text-red-800">Anular {pago.numero_comprobante}</h2>
        <p className="text-sm text-slate-600">
          El comprobante queda en el historial marcado como anulado. El vencimiento del socio no se modifica.
        </p>
      </div>
      <div>
        <label htmlFor="motivo" className="label">
          Motivo
        </label>
        <input id="motivo" className="input" placeholder="Ej: cobro duplicado" {...register('motivo')} />
        {errors.motivo && <p className="field-error">{errors.motivo.message}</p>}
      </div>
      <div className="flex gap-2">
        <button type="submit" className="btn-danger" disabled={mutation.isPending}>
          {mutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />} Confirmar anulación
        </button>
        <button type="button" className="btn-secondary" onClick={onDone}>
          Cancelar
        </button>
      </div>
    </form>
  );
};

export const PagoDetailPage = () => {
  const { id = '' } = useParams();
  const { user } = useAuth();
  const [mode, setMode] = useState<'ver' | 'editar' | 'anular'>('ver');

  const query = useQuery({ queryKey: ['pagos', 'detail', id], queryFn: () => pagosApi.get(id) });

  const backTo = { to: '/pagos', label: 'Volver a pagos' };

  if (query.isLoading) return <LoadingState />;
  if (query.isError)
    return (
      <>
        <PageHeader title="Detalle del pago" backTo={backTo} />
        <ErrorState error={query.error} />
      </>
    );

  const pago = query.data!.data;
  const puedeAnular = user?.rol === 'ADMIN' && !pago.anulado;

  return (
    <>
      <PageHeader
        title={`Comprobante ${pago.numero_comprobante}`}
        description={formatFechaHora(pago.fecha_pago)}
        backTo={backTo}
        actions={
          mode === 'ver' &&
          !pago.anulado && (
            <>
              <button type="button" className="btn-secondary" onClick={() => setMode('editar')}>
                <Pencil className="h-4 w-4" /> Editar
              </button>
              {puedeAnular && (
                <button type="button" className="btn-danger" onClick={() => setMode('anular')}>
                  <Ban className="h-4 w-4" /> Anular pago
                </button>
              )}
            </>
          )
        }
      />

      <div className="space-y-6">
        <section className="card">
          <div className="mb-4 flex items-center gap-3">
            <StatusBadge status={pago.anulado ? 'ANULADO' : 'VIGENTE'} />
            {pago.anulado && <span className="text-sm text-slate-600">Motivo: {pago.motivo_anulacion}</span>}
          </div>
          <dl className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <Dato label="Socio">{pago.socio_nombre}</Dato>
            <Dato label="DNI">{pago.socio_dni}</Dato>
            <Dato label="Plan">{pago.plan_nombre}</Dato>
            <Dato label="Monto">{formatMonto(pago.monto)}</Dato>
            <Dato label="Método de pago">{METODO_LABEL[pago.metodo_pago]}</Dato>
            <Dato label="Período cubierto">
              {formatDia(pago.periodo_desde)} al {formatDia(pago.periodo_hasta)}
            </Dato>
            <Dato label="Registrado por">{pago.registrado_por}</Dato>
            <Dato label="Turno">{TURNO_LABEL[pago.turno]}</Dato>
          </dl>
        </section>

        {mode === 'editar' && <EditForm pago={pago} onDone={() => setMode('ver')} />}
        {mode === 'anular' && <AnularForm pago={pago} onDone={() => setMode('ver')} />}
      </div>
    </>
  );
};
