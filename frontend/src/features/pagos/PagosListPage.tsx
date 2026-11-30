import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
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
import { pagosApi } from './pagos.api';
import { formatDia, formatFechaHora, formatMonto } from './pagos.format';
import { METODO_LABEL, PROFESORES, TURNO_LABEL, type MetodoPago, type Pago } from './pagos.types';

const FILTERS: FilterDef[] = [
  {
    key: 'metodo_pago',
    label: 'Método',
    options: Object.entries(METODO_LABEL).map(([value, label]) => ({ value, label })),
  },
  { key: 'registrado_por', label: 'Profesor', options: PROFESORES.map((p) => ({ value: p, label: p })) },
  { key: 'turno', label: 'Turno', options: Object.entries(TURNO_LABEL).map(([value, label]) => ({ value, label })) },
  {
    key: 'anulado',
    label: 'Estado',
    options: [
      { value: 'false', label: 'Vigentes' },
      { value: 'true', label: 'Anulados' },
    ],
  },
];

const COLUMNS: Column<Pago>[] = [
  { key: 'numero_comprobante', header: 'Comprobante', sortable: true },
  { key: 'fecha_pago', header: 'Fecha', sortable: true, render: (p) => formatFechaHora(p.fecha_pago) },
  {
    key: 'socio_nombre',
    header: 'Socio',
    sortable: true,
    render: (p) => (
      <div>
        <p className="font-medium text-slate-900">{p.socio_nombre}</p>
        <p className="text-xs text-slate-500">DNI {p.socio_dni}</p>
      </div>
    ),
  },
  { key: 'plan_nombre', header: 'Plan', sortable: true },
  { key: 'monto', header: 'Monto', sortable: true, align: 'right', render: (p) => formatMonto(p.monto) },
  { key: 'metodo_pago', header: 'Método', sortable: true, render: (p) => METODO_LABEL[p.metodo_pago] },
  { key: 'registrado_por', header: 'Profesor', sortable: true },
  { key: 'turno', header: 'Turno', sortable: true, render: (p) => TURNO_LABEL[p.turno] },
  { key: 'periodo_hasta', header: 'Cubre hasta', render: (p) => formatDia(p.periodo_hasta) },
  {
    key: 'anulado',
    header: 'Estado',
    render: (p) => <StatusBadge status={p.anulado ? 'ANULADO' : 'VIGENTE'} />,
  },
];

const EXPORT_COLUMNS: ExportColumn<Pago>[] = [
  { header: 'Comprobante', value: (p) => p.numero_comprobante },
  { header: 'Fecha', value: (p) => formatFechaHora(p.fecha_pago) },
  { header: 'Socio', value: (p) => p.socio_nombre },
  { header: 'DNI', value: (p) => p.socio_dni },
  { header: 'Plan', value: (p) => p.plan_nombre },
  { header: 'Monto', value: (p) => p.monto },
  { header: 'Método', value: (p) => METODO_LABEL[p.metodo_pago] },
  { header: 'Profesor', value: (p) => p.registrado_por },
  { header: 'Turno', value: (p) => TURNO_LABEL[p.turno] },
  { header: 'Período', value: (p) => `${formatDia(p.periodo_desde)} al ${formatDia(p.periodo_hasta)}` },
  { header: 'Estado', value: (p) => (p.anulado ? `Anulado: ${p.motivo_anulacion ?? ''}` : 'Vigente') },
];

export const PagosListPage = () => {
  const navigate = useNavigate();
  const [params, setParams] = useListParams({ sortBy: 'fecha_pago', order: 'desc' });

  const pagos = useQuery({
    queryKey: ['pagos', 'list', params],
    queryFn: () => pagosApi.list(params),
    placeholderData: keepPreviousData,
  });
  const { page, limit, ...filtros } = params;
  void page;
  void limit;
  const resumen = useQuery({
    queryKey: ['pagos', 'resumen', filtros],
    queryFn: () => pagosApi.resumen(filtros),
    placeholderData: keepPreviousData,
  });

  const totales = resumen.data?.data;
  const meta = pagos.data?.meta;

  return (
    <>
      <PageHeader
        title="Pagos y Cuotas"
        description="Caja de cobros por socio, profesor y turno"
        actions={
          <Link to="/pagos/nuevo" className="btn-primary">
            <Plus className="h-4 w-4" /> Registrar pago
          </Link>
        }
      />

      <section className="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="card">
          <p className="text-sm text-slate-500">Recaudado con los filtros actuales</p>
          <p className="text-2xl font-bold text-slate-900">{totales ? formatMonto(totales.monto_total) : '—'}</p>
          <p className="text-xs text-slate-400">{totales ? `${totales.cantidad} cobros vigentes` : ' '}</p>
        </div>
        {(Object.keys(METODO_LABEL) as MetodoPago[]).map((metodo) => (
          <div key={metodo} className="card">
            <p className="text-sm text-slate-500">{METODO_LABEL[metodo]}</p>
            <p className="text-xl font-semibold text-slate-900">
              {totales ? formatMonto(totales.por_metodo[metodo]) : '—'}
            </p>
          </div>
        ))}
      </section>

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
          {(params.desde || params.hasta) && (
            <button type="button" className="btn-secondary" onClick={() => setParams({ desde: '', hasta: '' })}>
              Quitar fechas
            </button>
          )}
        </div>

        <SearchAndFilters
          search={String(params.search ?? '')}
          onSearchChange={(search) => setParams({ search })}
          searchPlaceholder="Socio, DNI o comprobante"
          filters={FILTERS}
          filterValues={params}
          onFilterChange={(key, value) => setParams({ [key]: value })}
          total={meta?.total ?? 0}
          counterLabel={{ singular: 'pago encontrado', plural: 'pagos encontrados' }}
          limit={params.limit ?? 10}
          onLimitChange={(newLimit) => setParams({ limit: newLimit })}
          actions={
            <ExportReportButton
              title="Reporte de Caja"
              filename="reporte-caja"
              columns={EXPORT_COLUMNS}
              getRows={() => pagosApi.listAll(params)}
            />
          }
        />

        {pagos.isError ? (
          <ErrorState error={pagos.error} onRetry={() => pagos.refetch()} />
        ) : (
          <DataTable
            columns={COLUMNS}
            rows={pagos.data?.data ?? []}
            rowKey={(p) => p.id}
            sortBy={params.sortBy}
            order={params.order}
            onSortChange={(sortBy: string, order: SortOrder) => setParams({ sortBy, order })}
            onRowClick={(p) => navigate(`/pagos/${p.id}`)}
            isLoading={pagos.isLoading}
          />
        )}

        {meta && <Pagination meta={meta} onPageChange={(newPage) => setParams({ page: newPage })} />}
      </div>
    </>
  );
};
