import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, CalendarCheck, CreditCard, Loader2, Ban, UserPlus, Wallet, type LucideIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { getData, getPaginated } from '../../api/httpClient';
import { PageHeader } from '../../components/common/PageHeader';
import { useAuth } from '../../context/useAuth';

interface ResumenPagos {
  cantidad: number;
  monto_total: number;
}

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
        <KpiCard icon={AlertTriangle} label="Cuotas por vencer (5 días)" value="—" hint="Se completa con el módulo Socios" />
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

      <section className="mt-8 card">
        <h2 className="mb-2 text-lg font-semibold text-slate-900">Alertas de vencimiento</h2>
        <p className="text-sm text-slate-500">
          Los socios con la cuota por vencer en los próximos 5 días se listan acá cuando el módulo Socios esté conectado.
        </p>
      </section>
    </>
  );
};
