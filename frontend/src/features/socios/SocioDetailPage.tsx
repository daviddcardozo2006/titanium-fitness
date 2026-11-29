import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarCheck, CreditCard, Pencil, RotateCcw, UserX } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { PageHeader } from '../../components/common/PageHeader';
import { ErrorState, LoadingState } from '../../components/common/QueryState';
import { StatusBadge } from '../../components/common/StatusBadge';
import { useAuth } from '../../context/useAuth';
import type { ApiError, ApiResponse } from '../../types/api.types';
import { SocioForm } from './SocioForm';
import { toPayload, type SocioFormValues } from './socioForm.schema';
import { describirVencimiento, formatDia, nombreCompleto, sociosApi, usePlanes } from './socios.api';
import { ESTADO_LABEL, type Socio } from './socios.types';

const Dato = ({ label, children }: { label: string; children: ReactNode }) => (
  <div>
    <dt className="text-xs uppercase tracking-wide text-slate-400">{label}</dt>
    <dd className="text-sm font-medium text-slate-900">{children}</dd>
  </div>
);

export const SocioDetailPage = () => {
  const { id = '' } = useParams();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const planes = usePlanes();
  const [editando, setEditando] = useState(false);
  const [confirmarBaja, setConfirmarBaja] = useState(false);

  const socio = useQuery({ queryKey: ['socios', 'detalle', id], queryFn: () => sociosApi.get(id) });

  const onDone = async ({ msg }: ApiResponse<Socio>) => {
    await queryClient.invalidateQueries({ queryKey: ['socios'] });
    setEditando(false);
    setConfirmarBaja(false);
    toast.success(msg);
  };
  const onError = (error: unknown) => toast.error((error as ApiError).msg);

  const baja = useMutation({ mutationFn: () => sociosApi.remove(id), onSuccess: onDone, onError });
  const reactivar = useMutation({ mutationFn: () => sociosApi.update(id, { activo: true }), onSuccess: onDone, onError });

  if (socio.isLoading) return <LoadingState />;
  if (socio.isError || !socio.data) return <ErrorState error={socio.error} onRetry={() => socio.refetch()} />;

  const s = socio.data.data;
  const plan = planes.data?.find((p) => p.id === s.plan_actual);

  const guardar = async (values: SocioFormValues) => {
    try {
      await onDone(await sociosApi.update(id, toPayload(values, null)));
    } catch (error) {
      onError(error);
    }
  };

  return (
    <>
      <PageHeader
        title={nombreCompleto(s)}
        description={`Socio N.º ${s.id} · DNI ${s.dni}`}
        backTo={{ to: '/socios', label: 'Volver a socios' }}
        actions={
          <>
            {s.activo && (
              <Link to={`/pagos/nuevo?socio_id=${s.id}`} className="btn-primary">
                <CreditCard className="h-4 w-4" /> Cobrar cuota
              </Link>
            )}
            <Link to={`/pagos?socio_id=${s.id}`} className="btn-secondary">
              <CreditCard className="h-4 w-4" /> Ver pagos
            </Link>
            <Link to={`/asistencias?search=${s.dni}`} className="btn-secondary">
              <CalendarCheck className="h-4 w-4" /> Ver ingresos
            </Link>
          </>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="card space-y-4">
          <h2 className="text-lg font-semibold text-slate-900">Estado de cuota</h2>
          <StatusBadge status={s.estado} label={ESTADO_LABEL[s.estado]} />
          <dl className="grid gap-3">
            <Dato label="Vencimiento">
              {formatDia(s.fecha_vencimiento)}{' '}
              <span className="text-slate-500">({describirVencimiento(s.dias_para_vencer)})</span>
            </Dato>
            <Dato label="Plan actual">
              {plan ? `${plan.nombre} ($${plan.precio.toLocaleString('es-AR')})` : `Plan ${s.plan_actual}`}
            </Dato>
            <Dato label="Apto médico">{s.apto_medico_vigente ? 'Vigente' : 'No vigente'}</Dato>
            <Dato label="Alta">
              {formatDia(s.created_at)} · por {s.created_by}
            </Dato>
          </dl>

          {user?.rol === 'ADMIN' && (
            <div className="border-t border-slate-100 pt-4">
              {s.activo ? (
                confirmarBaja ? (
                  <div className="space-y-2">
                    <p className="text-sm text-slate-600">El socio no va a poder ingresar. Su historial se conserva.</p>
                    <div className="flex gap-2">
                      <button type="button" className="btn-danger" disabled={baja.isPending} onClick={() => baja.mutate()}>
                        Confirmar baja
                      </button>
                      <button type="button" className="btn-secondary" onClick={() => setConfirmarBaja(false)}>
                        Cancelar
                      </button>
                    </div>
                  </div>
                ) : (
                  <button type="button" className="btn-secondary text-red-700" onClick={() => setConfirmarBaja(true)}>
                    <UserX className="h-4 w-4" /> Dar de baja
                  </button>
                )
              ) : (
                <button type="button" className="btn-secondary" disabled={reactivar.isPending} onClick={() => reactivar.mutate()}>
                  <RotateCcw className="h-4 w-4" /> Reactivar socio
                </button>
              )}
            </div>
          )}
        </section>

        <section className="card lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900">Datos del socio</h2>
            {s.activo && !editando && (
              <button type="button" className="btn-secondary" onClick={() => setEditando(true)}>
                <Pencil className="h-4 w-4" /> Editar
              </button>
            )}
          </div>
          <SocioForm
            key={`${s.updated_at}-${editando}`}
            defaultValues={{
              dni: s.dni,
              nombre: s.nombre,
              apellido: s.apellido,
              email: s.email ?? '',
              telefono: s.telefono ?? '',
              apto_medico_vigente: s.apto_medico_vigente,
              plan_actual: s.plan_actual,
            }}
            submitLabel="Guardar cambios"
            onSubmit={guardar}
            readOnly={!editando}
            extraActions={
              <button type="button" className="btn-secondary" onClick={() => setEditando(false)}>
                Cancelar
              </button>
            }
          />
          {!s.activo && <p className="mt-3 text-sm text-slate-500">Reactivá al socio para editar sus datos.</p>}
        </section>
      </div>
    </>
  );
};
