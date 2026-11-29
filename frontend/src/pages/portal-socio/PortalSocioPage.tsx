import { useQuery } from '@tanstack/react-query';
import { Clock, IdCard, QrCode } from 'lucide-react';
import { getPaginated } from '../../api/httpClient';
import { PageHeader } from '../../components/common/PageHeader';
import { useAuth } from '../../context/useAuth';

interface Plan {
  id: string;
  nombre: string;
  descripcion: string;
  precio: number;
  duracion_dias: number;
}

const currency = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 });

const TURNOS = [
  { profe: 'Fer', horario: 'Lunes a viernes por la mañana · Lunes y miércoles tarde-noche' },
  { profe: 'Lauti', horario: 'Lunes a viernes por la tarde' },
  { profe: 'Ale', horario: 'Martes, jueves y viernes tarde-noche' },
];

export const PortalSocioPage = () => {
  const { user } = useAuth();
  const planes = useQuery({ queryKey: ['planes'], queryFn: () => getPaginated<Plan>('/planes', { limit: 20 }) });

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
          <p className="text-sm text-slate-500">
            El estado y el vencimiento de tu cuota se muestran acá cuando el módulo Socios esté conectado.
          </p>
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
