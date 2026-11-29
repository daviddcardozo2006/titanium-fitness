import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  Ban,
  CalendarCheck,
  Clock,
  CreditCard,
  Loader2,
  UserPlus,
  Users,
  UserX,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { getData, getPaginated } from '../../api/httpClient';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { useAuth } from '../../context/useAuth';

interface ResumenPagos {
  cantidad: number;
  monto_total: number;
}

interface AlertaCuota {
  id: string;
  nombre: string;
  apellido: string;
  dni: string;
  telefono: string | null;
  fecha_vencimiento: string;
  dias_para_vencer: number;
  estado: string;
}

interface DashboardSummary {
  socios: { total: number; activos: number; por_estado: Record<string, number> };
  alertas_vencimiento: AlertaCuota[];
  en_gracia: AlertaCuota[];
}

const ESTADO_LABEL: Record<string, string> = { POR_VENCER: 'Por vencer', MORA_GRACIA: 'En gracia' };

const formatDia = (dia: string): string => dia.split('-').reverse().join('/');

const describirVencimiento = (dias: number): string => {
  if (dias === 0) return 'Vence hoy';
  if (dias > 0) return `Vence en ${dias} ${dias === 1 ? 'día' : 'días'}`;
  return `Venció hace ${-dias} ${dias === -1 ? 'día' : 'días'}`;
};

const AlertList = ({ title, hint, rows, loading }: { title: string; hint: string; rows?: AlertaCuota[]; loading: boolean }) => (
  <section className="card">
    <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
    <p className="mb-3 text-sm text-slate-500">{hint}</p>
    {loading ? (
      <Loader2 className="h-5 w-5 animate-spin text-slate-400" />
    ) : !rows?.length ? (
      <p className="text-sm text-slate-500">No hay socios en esta situación.</p>
    ) : (
      <ul className="divide-y divide-slate-100">
        {rows.map((alerta) => (
          <li key={alerta.id} className="flex items-center justify-between gap-3 py-2 text-sm">
            <div className="min-w-0">
              <Link to={`/socios/${alerta.id}`} className="font-medium text-slate-900 hover:text-orange-700">
                {alerta.nombre} {alerta.apellido}
              </Link>
              <p className="text-slate-500">
                {describirVencimiento(alerta.dias_para_vencer)} ({formatDia(alerta.fecha_vencimiento)})
                {alerta.telefono && ` · Tel. ${alerta.telefono}`}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <StatusBadge status={alerta.estado} label={ESTADO_LABEL[alerta.estado]} />
              <Link to={`/pagos/nuevo?socio_id=${alerta.id}`} className="btn-secondary py-1">
                <CreditCard className="h-4 w-4" /> Cobrar
              </Link>
            </div>
          </li>
        ))}
      </ul>
    )}
  </section>
);

const currency = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 });

/** Primer día del mes en curso (YYYY-MM-DD), hora local. */
const firstDayOfMonth = (): string => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
};

const KpiCard = ({
  icon: Icon,
  label,
  value,
  hint,
  loading,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  hint?: string;
  loading?: boolean;
}) => (
  <div className="card flex items-start gap-4">
    <div className="rounded-md bg-orange-100 p-2 text-orange-700">
      <Icon className="h-5 w-5" />
    </div>
    <div>
      <p className="text-sm text-slate-500">{label}</p>
      <p className="text-2xl font-bold text-slate-900">
        {loading ? <Loader2 className="mt-1 h-5 w-5 animate-spin text-slate-400" /> : value}
      </p>
      {hint && <p className="text-xs text-slate-400">{hint}</p>}
    </div>
  </div>
);

export const DashboardPage = () => {
  const { user } = useAuth();
  const desde = firstDayOfMonth();

  const summary = useQuery({
    queryKey: ['dashboard', 'summary'],
    queryFn: () => getData<DashboardSummary>('/dashboard/summary'),
  });
  const socios = summary.data?.data;
  const count = (estado: string) => (socios ? String(socios.socios.por_estado[estado] ?? 0) : '—');

  const recaudacion = useQuery({
    queryKey: ['dashboard', 'recaudacion', desde],
    queryFn: () => getData<ResumenPagos>('/pagos/resumen', { desde }),
  });
  const ingresos = useQuery({
    queryKey: ['dashboard', 'ingresos'],
    queryFn: () => getPaginated('/asistencias', { limit: 1 }),
  });
  const denegados = useQuery({
    queryKey: ['dashboard', 'denegados'],
    queryFn: () => getPaginated('/asistencias', { limit: 1, estado_cuota_al_ingresar: 'DENEGADO' }),
  });

  return (
    <>
      <PageHeader title={`Hola, ${user?.nombre}`} description="Resumen de la actividad de Titanium Fitness" />

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          icon={Wallet}
          label="Recaudación del mes"
          value={recaudacion.data ? currency.format(recaudacion.data.data.monto_total) : '—'}
          hint={recaudacion.data ? `${recaudacion.data.data.cantidad} cobros` : undefined}
          loading={recaudacion.isLoading}
        />
        <KpiCard
          icon={CalendarCheck}
          label="Ingresos registrados"
          value={ingresos.data ? String(ingresos.data.meta.total) : '—'}
          loading={ingresos.isLoading}
        />
        <KpiCard
          icon={Ban}
          label="Accesos denegados"
          value={denegados.data ? String(denegados.data.meta.total) : '—'}
          hint="Cuota vencida o Anti-Passback"
          loading={denegados.isLoading}
        />
        <KpiCard
          icon={AlertTriangle}
          label="Cuotas por vencer (5 días)"
          value={count('POR_VENCER')}
          hint="Avisarles antes del vencimiento"
          loading={summary.isLoading}
        />
      </section>

      <section className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          icon={Users}
          label="Socios activos"
          value={socios ? String(socios.socios.activos) : '—'}
          hint={socios ? `${count('ACTIVO')} al día` : undefined}
          loading={summary.isLoading}
        />
        <KpiCard icon={Clock} label="En gracia" value={count('MORA_GRACIA')} hint="Vencidos hace 1 a 5 días" loading={summary.isLoading} />
        <KpiCard icon={Ban} label="Cuota vencida" value={count('VENCIDO')} hint="No pueden ingresar" loading={summary.isLoading} />
        <KpiCard icon={UserX} label="Dados de baja" value={count('INACTIVO')} loading={summary.isLoading} />
      </section>

      <section className="mt-8">
        <h2 className="mb-3 text-lg font-semibold text-slate-900">Accesos rápidos</h2>
        <div className="flex flex-wrap gap-3">
          <Link to="/socios/nuevo" className="btn-primary">
            <UserPlus className="h-4 w-4" /> Nuevo socio
          </Link>
          <Link to="/pagos/nuevo" className="btn-primary">
            <CreditCard className="h-4 w-4" /> Cobrar cuota
          </Link>
          <Link to="/asistencias/checkin" className="btn-primary">
            <CalendarCheck className="h-4 w-4" /> Terminal Check-in
          </Link>
        </div>
      </section>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <AlertList
          title="Alertas de vencimiento"
          hint="Socios cuya cuota vence en los próximos 5 días"
          rows={socios?.alertas_vencimiento}
          loading={summary.isLoading}
        />
        <AlertList
          title="En período de gracia"
          hint="Ingresan hasta 5 días después del vencimiento: recordarles el pago"
          rows={socios?.en_gracia}
          loading={summary.isLoading}
        />
      </div>
    </>
  );
};
