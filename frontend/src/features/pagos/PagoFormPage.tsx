import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import { useEffect } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { z } from 'zod';
import { PageHeader } from '../../components/common/PageHeader';
import type { ApiError } from '../../types/api.types';
import { pagosApi } from './pagos.api';
import { formatDia, formatMonto } from './pagos.format';
import { METODO_LABEL, type MetodoPago } from './pagos.types';
import { SocioSelector } from './SocioSelector';

const schema = z.object({
  socio_id: z.string().trim().min(1, 'Elegí un socio'),
  plan_id: z.string().min(1, 'Elegí un plan'),
  metodo_pago: z.enum(['EFECTIVO', 'TRANSFERENCIA', 'MERCADO_PAGO'], { error: 'Elegí un método de pago' }),
  monto: z.number({ error: 'Ingresá un monto' }).positive('El monto debe ser mayor a 0'),
});
type FormValues = z.infer<typeof schema>;

export const PagoFormPage = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const planes = useQuery({ queryKey: ['planes'], queryFn: pagosApi.planes });

  // "Cobrar" desde el dashboard o el detalle del socio llega con ?socio_id=<id>.
  const [searchParams] = useSearchParams();
  const socioParam = searchParams.get('socio_id') ?? '';
  const socioInicial = useQuery({
    queryKey: ['socios', 'detalle', socioParam],
    queryFn: () => pagosApi.socio(socioParam),
    enabled: socioParam !== '',
    retry: false,
  });

  const {
    register,
    control,
    handleSubmit,
    setValue,
    getValues,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { socio_id: socioParam, plan_id: '', metodo_pago: 'EFECTIVO' },
  });

  const mutation = useMutation({
    mutationFn: pagosApi.registrar,
    onSuccess: ({ data: pago }) => {
      toast.success(`Pago ${pago.numero_comprobante} registrado. Cuota al día hasta el ${formatDia(pago.periodo_hasta)}.`);
      queryClient.invalidateQueries({ queryKey: ['pagos'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['socios'] });
      navigate(`/pagos/${pago.id}`);
    },
    onError: (error: ApiError) => toast.error(error.msg),
  });

  // Con el socio preseleccionado, se propone su plan actual y su precio.
  useEffect(() => {
    const plan = planes.data?.data.find((p) => p.id === socioInicial.data?.data.plan_actual);
    if (plan && !getValues('plan_id')) {
      setValue('plan_id', plan.id);
      setValue('monto', plan.precio, { shouldValidate: true });
    }
  }, [planes.data, socioInicial.data, getValues, setValue]);

  const onPlanChange = (planId: string) => {
    const plan = planes.data?.data.find((p) => p.id === planId);
    if (plan) setValue('monto', plan.precio, { shouldValidate: true });
  };

  return (
    <>
      <PageHeader
        title="Registrar pago"
        description="Cobro o renovación de cuota. El período se calcula a partir del vencimiento del socio."
        backTo={{ to: '/pagos', label: 'Volver a pagos' }}
      />

      <form onSubmit={handleSubmit((values) => mutation.mutate(values))} className="card max-w-2xl space-y-5" noValidate>
        <div>
          <label htmlFor="socio_id" className="label">
            Socio
          </label>
          <Controller
            control={control}
            name="socio_id"
            render={({ field }) => (
              <SocioSelector
                key={socioInicial.data ? 'preseleccionado' : 'vacio'}
                id="socio_id"
                value={field.value}
                onChange={field.onChange}
                inicial={socioInicial.data?.data}
              />
            )}
          />
          {errors.socio_id && <p className="field-error">{errors.socio_id.message}</p>}
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="plan_id" className="label">
              Plan
            </label>
            <select
              id="plan_id"
              className="input"
              disabled={planes.isLoading}
              {...register('plan_id', { onChange: (event) => onPlanChange(event.target.value) })}
            >
              <option value="">{planes.isLoading ? 'Cargando planes…' : 'Elegí un plan'}</option>
              {planes.data?.data.map((plan) => (
                <option key={plan.id} value={plan.id}>
                  {plan.nombre} · {formatMonto(plan.precio)} · {plan.duracion_dias} {plan.duracion_dias === 1 ? 'día' : 'días'}
                </option>
              ))}
            </select>
            {errors.plan_id && <p className="field-error">{errors.plan_id.message}</p>}
            {planes.isError && <p className="field-error">No se pudieron cargar los planes.</p>}
          </div>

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
        </div>

        <div className="max-w-xs">
          <label htmlFor="monto" className="label">
            Monto
          </label>
          <input
            id="monto"
            type="number"
            min={1}
            step={1}
            className="input"
            placeholder="Precio del plan"
            {...register('monto', { valueAsNumber: true })}
          />
          {errors.monto && <p className="field-error">{errors.monto.message}</p>}
          <p className="mt-1 text-xs text-slate-500">Se completa con el precio del plan; podés modificarlo.</p>
        </div>

        <div className="flex gap-2">
          <button type="submit" className="btn-primary" disabled={mutation.isPending}>
            {mutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />} Registrar pago
          </button>
          <button type="button" className="btn-secondary" onClick={() => navigate('/pagos')}>
            Cancelar
          </button>
        </div>
      </form>
    </>
  );
};
