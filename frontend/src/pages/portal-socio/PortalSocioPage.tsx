import { useQuery } from '@tanstack/react-query';
import { Clock, IdCard, QrCode } from 'lucide-react';
import { getData, getPaginated } from '../../api/httpClient';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { useAuth } from '../../context/useAuth';

interface Plan {
  id: string;
  nombre: string;
  descripcion: string;
  precio: number;
  duracion_dias: number;
}

interface MiCuota {
  estado: string;
  fecha_vencimiento: string;
  dias_para_vencer: number;
  plan_actual: string;
}

const MENSAJE_ESTADO: Record<string, string> = {
  ACTIVO: 'Tu cuota está al día.',
  POR_VENCER: 'Tu cuota vence pronto: acercate a recepción para renovarla.',
  MORA_GRACIA: 'Tu cuota está vencida. Podés ingresar hasta 5 días después del vencimiento: renovala cuanto antes.',
  VENCIDO: 'Tu cuota está vencida y no podés ingresar. Renovala en recepción.',
  INACTIVO: 'Tu cuenta está dada de baja. Consultá en recepción.',
};

const ESTADO_LABEL: Record<string, string> = {
  ACTIVO: 'Al día',
  POR_VENCER: 'Por vencer',
  MORA_GRACIA: 'En gracia',
  VENCIDO: 'Vencido',
  INACTIVO: 'Dado de baja',
};

const formatDia = (dia: string): string => dia.split('-').reverse().join('/');

const currency = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 });

const TURNOS = [
  { profe: 'Fer', horario: 'Lunes a viernes por la mañana · Lunes y miércoles tarde-noche' },
  { profe: 'Lauti', horario: 'Lunes a viernes por la tarde' },
  { profe: 'Ale', horario: 'Martes, jueves y viernes tarde-noche' },
];

export const PortalSocioPage = () => {
  const { user } = useAuth();
  const planes = useQuery({ queryKey: ['planes'], queryFn: () => getPaginated<Plan>('/planes', { limit: 20 }) });
  const cuota = useQuery({
    queryKey: ['socios', 'mi-cuota', user?.socio_id],
    queryFn: () => getData<MiCuota>(`/socios/${user?.socio_id}`),
    enabled: Boolean(user?.socio_id),
  });
  const miCuota = cuota.data?.data;
  const miPlan = planes.data?.data.find((plan) => plan.id === miCuota?.plan_actual);

  return (
    <>
      <PageHeader title="Portal del Socio" description="Tu credencial, horarios y planes vigentes" />

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card bg-slate-900 text-white">
          <div className="flex items-start justify-between">
            <div>
              <p className="flex items-center gap-2 text-sm text-slate-300">
                <IdCard className="h-4 w-4" /> Credencial digital
              </p>
              <p className="mt-2 text-2xl font-bold">{user?.nombre}</p>
              <p className="text-sm text-slate-300">{user?.email}</p>
              <p className="mt-4 text-sm text-slate-300">
                N.º de socio: <span className="font-mono text-white">{user?.socio_id ?? '—'}</span>
              </p>
            </div>
            <div className="rounded-md bg-white p-3 text-slate-900" aria-label="QR simulado">
              <QrCode className="h-20 w-20" />
            </div>
          </div>
          <p className="mt-4 text-xs text-slate-400">Mostrá este QR o tu DNI en recepción para ingresar.</p>
        </section>

        <section className="card">
          <h2 className="mb-2 text-lg font-semibold text-slate-900">Estado de tu cuota</h2>
          {!user?.socio_id && (
            <p className="text-sm text-slate-500">Tu cuenta todavía no está vinculada a un socio. Consultá en recepción.</p>
          )}
          {cuota.isLoading && <p className="text-sm text-slate-500">Cargando tu cuota…</p>}
          {cuota.isError && <p className="text-sm text-red-600">No se pudo cargar el estado de tu cuota.</p>}
          {miCuota && (
            <div className="space-y-3">
              <StatusBadge status={miCuota.estado} label={ESTADO_LABEL[miCuota.estado]} />
              <p className="text-sm text-slate-700">{MENSAJE_ESTADO[miCuota.estado]}</p>
              <dl className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <dt className="text-xs uppercase tracking-wide text-slate-400">Vencimiento</dt>
                  <dd className="font-medium text-slate-900">{formatDia(miCuota.fecha_vencimiento)}</dd>
                </div>
                <div>
                  <dt className="text-xs uppercase tracking-wide text-slate-400">Plan</dt>
                  <dd className="font-medium text-slate-900">{miPlan?.nombre ?? '—'}</dd>
                </div>
              </dl>
            </div>
          )}
        </section>

        <section className="card">
          <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold text-slate-900">
            <Clock className="h-5 w-5" /> Horarios y profesores
          </h2>
          <ul className="space-y-2 text-sm">
            {TURNOS.map((turno) => (
              <li key={turno.profe}>
                <span className="font-semibold">{turno.profe}:</span> {turno.horario}
              </li>
            ))}
          </ul>
        </section>

        <section className="card">
          <h2 className="mb-3 text-lg font-semibold text-slate-900">Planes vigentes</h2>
          {planes.isLoading && <p className="text-sm text-slate-500">Cargando planes…</p>}
          {planes.isError && <p className="text-sm text-red-600">No se pudieron cargar los planes.</p>}
          <ul className="divide-y divide-slate-100">
            {planes.data?.data.map((plan) => (
              <li key={plan.id} className="flex items-center justify-between py-2 text-sm">
                <div>
                  <p className="font-medium text-slate-900">{plan.nombre}</p>
                  <p className="text-slate-500">{plan.descripcion}</p>
                </div>
                <span className="font-semibold">{currency.format(plan.precio)}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
};
