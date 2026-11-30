import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { ScanLine } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { DataTable, type Column } from '../../components/common/DataTable';
import { ExportReportButton } from '../../components/common/ExportReportButton';
import type { ExportColumn } from '../../components/common/exportStrategies';
import { PageHeader } from '../../components/common/PageHeader';
import { Pagination } from '../../components/common/Pagination';
import { ErrorState } from '../../components/common/QueryState';
import { SearchAndFilters, type FilterDef } from '../../components/common/SearchAndFilters';
import { StatusBadge } from '../../components/common/StatusBadge';
import { useListParams } from '../../hooks/useListParams';
import type { SortOrder } from '../../types/api.types';
import { asistenciasApi } from './asistencias.api';
import { formatFechaHora, hoyArgentina } from './asistencias.format';
import {
  ESTADO_INGRESO_LABEL,
  ESTADOS_INGRESO,
  METODO_LABEL,
  METODOS_VALIDACION,
  PROFESORES,
  type Asistencia,
} from './asistencias.types';

const FILTERS: FilterDef[] = [
  {
    key: 'estado_cuota_al_ingresar',
    label: 'Resultado',
    options: ESTADOS_INGRESO.map((value) => ({ value, label: ESTADO_INGRESO_LABEL[value] })),
  },
  { key: 'metodo_validacion', label: 'Método', options: METODOS_VALIDACION.map((value) => ({ value, label: METODO_LABEL[value] })) },
  { key: 'registrado_por', label: 'Profesor', options: PROFESORES.map((p) => ({ value: p, label: p })) },
];

const COLUMNS: Column<Asistencia>[] = [
  { key: 'fecha_hora_ingreso', header: 'Fecha y hora', sortable: true, render: (a) => formatFechaHora(a.fecha_hora_ingreso) },
  {
    key: 'socio_nombre',
    header: 'Socio',
    sortable: true,
    render: (a) => (
      <div>
        <p className="font-medium text-slate-900">{a.socio_nombre}</p>
        <p className="text-xs text-slate-500">DNI {a.socio_dni}</p>
      </div>
    ),
  },
  {
    key: 'estado_cuota_al_ingresar',
    header: 'Resultado',
    sortable: true,
    render: (a) => <StatusBadge status={a.estado_cuota_al_ingresar} label={ESTADO_INGRESO_LABEL[a.estado_cuota_al_ingresar]} />,
  },
  { key: 'metodo_validacion', header: 'Método', sortable: true, render: (a) => METODO_LABEL[a.metodo_validacion] },
  { key: 'registrado_por', header: 'Profesor', sortable: true },
  { key: 'observacion', header: 'Observación', render: (a) => <span className="text-slate-600">{a.observacion ?? '—'}</span> },
];

const EXPORT_COLUMNS: ExportColumn<Asistencia>[] = [
  { header: 'Fecha y hora', value: (a) => formatFechaHora(a.fecha_hora_ingreso) },
  { header: 'Socio', value: (a) => a.socio_nombre },
  { header: 'DNI', value: (a) => a.socio_dni },
  { header: 'Resultado', value: (a) => ESTADO_INGRESO_LABEL[a.estado_cuota_al_ingresar] },
  { header: 'Método', value: (a) => METODO_LABEL[a.metodo_validacion] },
  { header: 'Profesor', value: (a) => a.registrado_por },
  { header: 'Observación', value: (a) => a.observacion },
];

export const AsistenciasListPage = () => {
  const navigate = useNavigate();
  // Lee ?search= de la URL: el detalle del socio enlaza a /asistencias?search=<dni>.
  const [params, setParams] = useListParams({ sortBy: 'fecha_hora_ingreso', order: 'desc' });

  const asistencias = useQuery({
    queryKey: ['asistencias', 'list', params],
    queryFn: () => asistenciasApi.list(params),
    placeholderData: keepPreviousData,
  });

  const meta = asistencias.data?.meta;
  const hoy = hoyArgentina();
  const soloHoy = params.desde === hoy && params.hasta === hoy;

  return (
    <>
      <PageHeader
        title="Asistencias y Acceso"
        description="Historial de ingresos validados en el mostrador"
        actions={
          <Link to="/asistencias/checkin" className="btn-primary">
            <ScanLine className="h-4 w-4" /> Terminal Check-in
          </Link>
        }
      />

      <div className="card space-y-4">
        <div className="flex flex-wrap items-end gap-3 text-sm">
          <label className="flex flex-col gap-1">
            <span className="text-slate-600">Desde</span>
            <input
              type="date"
              className="input w-auto"
              value={String(params.desde ?? '')}
              max={params.hasta ? String(params.hasta) : undefined}
              onChange={(event) => setParams({ desde: event.target.value })}
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-slate-600">Hasta</span>
            <input
              type="date"
              className="input w-auto"
              value={String(params.hasta ?? '')}
              min={params.desde ? String(params.desde) : undefined}
              onChange={(event) => setParams({ hasta: event.target.value })}
            />
          </label>
          <button
            type="button"
            className={soloHoy ? 'btn-primary' : 'btn-secondary'}
            onClick={() => setParams({ desde: hoy, hasta: hoy })}
          >
            Hoy
          </button>
          {(params.desde || params.hasta) && (
            <button type="button" className="btn-secondary" onClick={() => setParams({ desde: '', hasta: '' })}>
              Quitar fechas
            </button>
          )}
        </div>

        <SearchAndFilters
          search={String(params.search ?? '')}
          onSearchChange={(search) => setParams({ search })}
          searchPlaceholder="Socio o DNI"
          filters={FILTERS}
          filterValues={params}
          onFilterChange={(key, value) => setParams({ [key]: value })}
          total={meta?.total ?? 0}
          counterLabel={{ singular: 'ingreso encontrado', plural: 'ingresos encontrados' }}
          limit={params.limit ?? 10}
          onLimitChange={(newLimit) => setParams({ limit: newLimit })}
          actions={
            <ExportReportButton
              title="Planilla de Concurrencia"
              filename="planilla-concurrencia"
              columns={EXPORT_COLUMNS}
              getRows={() => asistenciasApi.listAll(params)}
            />
          }
        />

        {asistencias.isError ? (
          <ErrorState error={asistencias.error} onRetry={() => asistencias.refetch()} />
        ) : (
          <DataTable
            columns={COLUMNS}
            rows={asistencias.data?.data ?? []}
            rowKey={(a) => a.id}
            sortBy={params.sortBy}
            order={params.order}
            onSortChange={(sortBy: string, order: SortOrder) => setParams({ sortBy, order })}
            onRowClick={(a) => navigate(`/asistencias/${a.id}`)}
            isLoading={asistencias.isLoading}
          />
        )}

        {meta && <Pagination meta={meta} onPageChange={(newPage) => setParams({ page: newPage })} />}
      </div>
    </>
  );
};
