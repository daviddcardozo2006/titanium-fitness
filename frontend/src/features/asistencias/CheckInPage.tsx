import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, CheckCircle2, CreditCard, History, Loader2, QrCode, ScanLine, XCircle, type LucideIcon } from 'lucide-react';
import { useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import type { ApiError, ApiResponse } from '../../types/api.types';
import { asistenciasApi } from './asistencias.api';
import { ANTI_PASSBACK, formatFechaHora, formatHora } from './asistencias.format';
import { METODOS_VALIDACION, type Asistencia, type MetodoValidacion } from './asistencias.types';

type Tono = 'verde' | 'amarillo' | 'rojo';

const TONOS: Record<Tono, { caja: string; icono: LucideIcon; color: string }> = {
  verde: { caja: 'border-green-300 bg-green-50', icono: CheckCircle2, color: 'text-green-700' },
  amarillo: { caja: 'border-amber-300 bg-amber-50', icono: AlertTriangle, color: 'text-amber-700' },
  rojo: { caja: 'border-red-300 bg-red-50', icono: XCircle, color: 'text-red-700' },
};

/** Verde: al día. Amarillo: por vencer o en gracia (recordar pago). Rojo: denegado. */
const tonoDe = ({ estado_cuota_al_ingresar: estado, observacion }: Asistencia): Tono => {
  if (estado === 'DENEGADO') return 'rojo';
  if (estado === 'EN_GRACIA' || observacion?.toLowerCase().includes('vence')) return 'amarillo';
  return 'verde';
};

const TITULO: Record<Tono, string> = {
  verde: 'Acceso permitido',
  amarillo: 'Acceso permitido: recordar el pago',
  rojo: 'Acceso denegado',
};

/** Tiene sentido ofrecer el cobro si la cuota está vencida o en gracia (no por anti-passback ni por baja). */
const puedeCobrar = ({ estado_cuota_al_ingresar: estado, observacion }: Asistencia): boolean =>
  estado === 'EN_GRACIA' || (estado === 'DENEGADO' && Boolean(observacion?.startsWith('Cuota vencida')));

const Resultado = ({ asistencia }: { asistencia: Asistencia }) => {
  const tono = TONOS[tonoDe(asistencia)];
  const Icono = tono.icono;

  return (
    <section className={`rounded-2xl border-2 p-6 ${tono.caja}`} aria-live="polite">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-4">
          <Icono className={`h-14 w-14 shrink-0 ${tono.color}`} />
          <div>
            <p className={`text-3xl font-bold ${tono.color}`}>{TITULO[tonoDe(asistencia)]}</p>
            <p className="mt-1 text-2xl font-semibold text-slate-900">{asistencia.socio_nombre}</p>
            <p className="text-slate-600">
              DNI {asistencia.socio_dni} · {formatHora(asistencia.fecha_hora_ingreso)} hs · registró {asistencia.registrado_por}
            </p>
            {asistencia.observacion && <p className="mt-3 text-lg font-medium text-slate-800">{asistencia.observacion}</p>}
          </div>
        </div>
        <StatusBadge status={asistencia.estado_cuota_al_ingresar} />
      </div>

      {puedeCobrar(asistencia) && (
        <div className="mt-5">
          <Link to={`/pagos/nuevo?socio_id=${asistencia.socio_id}`} className="btn-primary">
            <CreditCard className="h-4 w-4" /> Cobrar cuota
          </Link>
        </div>
      )}
    </section>
  );
};

export const CheckInPage = () => {
  const queryClient = useQueryClient();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dni, setDni] = useState('');
  const [metodo, setMetodo] = useState<MetodoValidacion>('DNI');
  const [errorLocal, setErrorLocal] = useState<string | null>(null);

  const ultimos = useQuery({
    queryKey: ['asistencias', 'ultimos'],
    queryFn: () => asistenciasApi.list({ limit: 5, sortBy: 'fecha_hora_ingreso', order: 'desc' }),
  });

  const checkIn = useMutation<ApiResponse<Asistencia>, ApiError>({
    mutationFn: () => asistenciasApi.checkIn({ dni, metodo_validacion: metodo }),
    onSuccess: () => {
      setDni('');
      queryClient.invalidateQueries({ queryKey: ['asistencias'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
    onSettled: () => inputRef.current?.focus(),
  });

  const enviar = (event: FormEvent) => {
    event.preventDefault();
    const limpio = dni.replace(/[.\s-]/g, '');
    if (!/^\d{7,8}$/.test(limpio)) {
      setErrorLocal('El DNI debe tener 7 u 8 dígitos');
      inputRef.current?.focus();
      return;
    }
    setErrorLocal(null);
    checkIn.mutate();
  };

  const error = errorLocal ?? (checkIn.isError ? checkIn.error.msg : null);

  return (
    <>
      <PageHeader
        title="Terminal Check-in"
        description="Ingresá el DNI del socio (o escaneá su QR) y presioná Enter"
        actions={
          <Link to="/asistencias" className="btn-secondary">
            <History className="h-4 w-4" /> Ver historial
          </Link>
        }
      />

      <div className="space-y-6">
        <form onSubmit={enviar} className="card space-y-4" noValidate>
          <div className="flex gap-2" role="group" aria-label="Método de validación">
            {METODOS_VALIDACION.map((opcion) => (
              <button
                key={opcion}
                type="button"
                onClick={() => {
                  setMetodo(opcion);
                  inputRef.current?.focus();
                }}
                className={metodo === opcion ? 'btn-primary' : 'btn-secondary'}
                aria-pressed={metodo === opcion}
              >
                {opcion === 'DNI' ? <ScanLine className="h-4 w-4" /> : <QrCode className="h-4 w-4" />}
                {opcion === 'DNI' ? 'DNI' : 'QR (simulado)'}
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <label htmlFor="dni" className="sr-only">
              DNI del socio
            </label>
            <input
              id="dni"
              ref={inputRef}
              autoFocus
              inputMode="numeric"
              autoComplete="off"
              placeholder="DNI, ej: 26678901"
              className="input h-16 flex-1 text-3xl tracking-widest"
              value={dni}
              onChange={(event) => setDni(event.target.value)}
              disabled={checkIn.isPending}
            />
            <button type="submit" className="btn-primary h-16 px-8 text-lg" disabled={checkIn.isPending || !dni.trim()}>
              {checkIn.isPending && <Loader2 className="h-5 w-5 animate-spin" />} Validar ingreso
            </button>
          </div>

          {error && (
            <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-red-800" role="alert">
              {error}
            </p>
          )}
        </form>

        {checkIn.data && !checkIn.isPending && !error && <Resultado asistencia={checkIn.data.data} />}

        <section className="card">
          <h2 className="mb-3 text-lg font-semibold text-slate-900">Últimos ingresos</h2>
          {ultimos.isLoading ? (
            <Loader2 className="h-5 w-5 animate-spin text-slate-400" />
          ) : !ultimos.data?.data.length ? (
            <p className="text-sm text-slate-500">Todavía no hay ingresos registrados.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {ultimos.data.data.map((a) => (
                <li key={a.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                  <Link to={`/asistencias/${a.id}`} className="min-w-0 hover:text-orange-700">
                    <span className="font-medium text-slate-900">{a.socio_nombre}</span>{' '}
                    <span className="text-slate-500">
                      · {formatFechaHora(a.fecha_hora_ingreso)} · {a.registrado_por}
                      {a.observacion?.includes(ANTI_PASSBACK) && ' · Anti-Passback'}
                    </span>
                  </Link>
                  <StatusBadge status={a.estado_cuota_al_ingresar} />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
};
