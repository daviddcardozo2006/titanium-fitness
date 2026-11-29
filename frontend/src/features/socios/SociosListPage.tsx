import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { UserPlus } from 'lucide-react';
import { useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { DataTable, type Column } from '../../components/common/DataTable';
import type { ExportColumn } from '../../components/common/exportStrategies';
import { ExportReportButton } from '../../components/common/ExportReportButton';
import { PageHeader } from '../../components/common/PageHeader';
import { Pagination } from '../../components/common/Pagination';
import { ErrorState } from '../../components/common/QueryState';
import { SearchAndFilters, type FilterDef } from '../../components/common/SearchAndFilters';
import { StatusBadge } from '../../components/common/StatusBadge';
import { useListParams } from '../../hooks/useListParams';
import type { SortOrder } from '../../types/api.types';
import { describirVencimiento, formatDia, sociosApi, usePlanes } from './socios.api';
import { ESTADO_LABEL, type EstadoSocio, type Socio } from './socios.types';

const ESTADOS = Object.keys(ESTADO_LABEL) as EstadoSocio[];

export const SociosListPage = () => {
  const navigate = useNavigate();
  const [params, setParams] = useListParams({ sortBy: 'apellido', order: 'asc' });
  const planes = usePlanes();
  const planNombre = (id: string) => planes.data?.find((plan) => plan.id === id)?.nombre ?? `Plan ${id}`;

  const socios = useQuery({
    queryKey: ['socios', params],
    queryFn: () => sociosApi.list(params),
    placeholderData: keepPreviousData,
  });

  const onSearchChange = useCallback((search: string) => setParams({ search }), [setParams]);

  const filters: FilterDef[] = [
    { key: 'estado', label: 'Estado', options: ESTADOS.map((value) => ({ value, label: ESTADO_LABEL[value] })) },
    {
      key: 'apto_medico_vigente',
      label: 'Apto médico',
      options: [
        { value: 'true', label: 'Vigente' },
        { value: 'false', label: 'No vigente' },
      ],
    },
    { key: 'plan_actual', label: 'Plan', options: (planes.data ?? []).map((plan) => ({ value: plan.id, label: plan.nombre })) },
  ];

  const columns: Column<Socio>[] = [
    { key: 'apellido', header: 'Apellido', sortable: true, render: (s) => <span className="font-medium text-slate-900">{s.apellido}</span> },
    { key: 'nombre', header: 'Nombre', sortable: true },
    { key: 'dni', header: 'DNI', sortable: true },
    { key: 'plan_actual', header: 'Plan', sortable: true, render: (s) => planNombre(s.plan_actual) },
    {
      key: 'fecha_vencimiento',
      header: 'Vencimiento',
      sortable: true,
      render: (s) => (
        <span>
          {formatDia(s.fecha_vencimiento)}{' '}
          <span className="text-xs text-slate-400">({describirVencimiento(s.dias_para_vencer)})</span>
        </span>
      ),
    },
    {
      key: 'apto_medico_vigente',
      header: 'Apto médico',
      render: (s) => (s.apto_medico_vigente ? 'Vigente' : <span className="text-red-700">No vigente</span>),
    },
    { key: 'estado', header: 'Estado', sortable: true, render: (s) => <StatusBadge status={s.estado} label={ESTADO_LABEL[s.estado]} /> },
  ];

  const exportColumns: ExportColumn<Socio>[] = [
    { header: 'ID', value: (s) => s.id },
    { header: 'Apellido', value: (s) => s.apellido },
    { header: 'Nombre', value: (s) => s.nombre },
    { header: 'DNI', value: (s) => s.dni },
    { header: 'Email', value: (s) => s.email },
    { header: 'Teléfono', value: (s) => s.telefono },
    { header: 'Plan', value: (s) => planNombre(s.plan_actual) },
    { header: 'Apto médico', value: (s) => (s.apto_medico_vigente ? 'Vigente' : 'No vigente') },
    { header: 'Vencimiento', value: (s) => formatDia(s.fecha_vencimiento) },
    { header: 'Estado', value: (s) => ESTADO_LABEL[s.estado] },
  ];

  return (
    <>
      <PageHeader title="Socios" description="Padrón del gimnasio con el estado de cuota de cada socio" />

      <div className="space-y-4">
        <SearchAndFilters
          search={String(params.search ?? '')}
          onSearchChange={onSearchChange}
          searchPlaceholder="Buscar por nombre, apellido, DNI o email"
          filters={filters}
          filterValues={params}
          onFilterChange={(key, value) => setParams({ [key]: value })}
          total={socios.data?.meta.total ?? 0}
          counterLabel={{ singular: 'socio encontrado', plural: 'socios encontrados' }}
          limit={Number(params.limit)}
          onLimitChange={(limit) => setParams({ limit })}
          actions={
            <>
              <ExportReportButton
                label="Exportar padrón"
                title="Padrón de socios"
                filename="padron-socios"
                columns={exportColumns}
                getRows={() => sociosApi.all(params)}
              />
              <Link to="/socios/nuevo" className="btn-primary">
                <UserPlus className="h-4 w-4" /> Nuevo socio
              </Link>
            </>
          }
        />

        {socios.isError ? (
          <ErrorState error={socios.error} onRetry={() => socios.refetch()} />
        ) : (
          <DataTable
            columns={columns}
            rows={socios.data?.data ?? []}
            rowKey={(s) => s.id}
            sortBy={String(params.sortBy)}
            order={params.order as SortOrder}
            onSortChange={(sortBy, order) => setParams({ sortBy, order })}
            onRowClick={(s) => navigate(`/socios/${s.id}`)}
            isLoading={socios.isLoading}
          />
        )}

        {socios.data && <Pagination meta={socios.data.meta} onPageChange={(page) => setParams({ page })} />}
      </div>
    </>
  );
};
