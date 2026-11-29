import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2, Save } from 'lucide-react';
import type { ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import { SOCIO_FORM_VACIO, socioFormSchema, type SocioFormValues } from './socioForm.schema';
import { usePlanes } from './socios.api';

interface SocioFormProps {
  defaultValues?: Partial<SocioFormValues>;
  submitLabel: string;
  onSubmit: (values: SocioFormValues) => Promise<unknown>;
  /** Solo lectura (detalle antes de tocar "Editar"). */
  readOnly?: boolean;
  /** Botones extra junto al de guardar (ej. Cancelar). */
  extraActions?: ReactNode;
}

/** Mismo formulario para el alta y para la edición desde el detalle. */
export const SocioForm = ({ defaultValues, submitLabel, onSubmit, readOnly = false, extraActions }: SocioFormProps) => {
  const planes = usePlanes();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<SocioFormValues>({ resolver: zodResolver(socioFormSchema), defaultValues: { ...SOCIO_FORM_VACIO, ...defaultValues } });

  const field = (name: 'dni' | 'nombre' | 'apellido' | 'email' | 'telefono', label: string, type = 'text', placeholder?: string) => (
    <div>
      <label htmlFor={name} className="label">
        {label}
      </label>
      <input id={name} type={type} placeholder={placeholder} className="input" disabled={readOnly} {...register(name)} />
      {errors[name] && <p className="field-error">{errors[name]?.message}</p>}
    </div>
  );

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4 sm:grid-cols-2" noValidate>
      {field('nombre', 'Nombre *')}
      {field('apellido', 'Apellido *')}
      {field('dni', 'DNI *', 'text', 'Ej: 30.123.456')}
      {field('email', 'Email', 'email')}
      {field('telefono', 'Teléfono', 'tel', 'Ej: 381-4512301')}

      <div>
        <label htmlFor="plan_actual" className="label">
          Plan *
        </label>
        <select id="plan_actual" className="input" disabled={readOnly || planes.isLoading} {...register('plan_actual')}>
          <option value="">{planes.isLoading ? 'Cargando planes…' : 'Elegí un plan'}</option>
          {planes.data?.map((plan) => (
            <option key={plan.id} value={plan.id}>
              {plan.nombre} · ${plan.precio.toLocaleString('es-AR')} · {plan.duracion_dias} días
            </option>
          ))}
        </select>
        {errors.plan_actual && <p className="field-error">{errors.plan_actual.message}</p>}
      </div>

      <label className="flex items-center gap-2 text-sm text-slate-700 sm:col-span-2">
        <input type="checkbox" className="h-4 w-4 accent-orange-600" disabled={readOnly} {...register('apto_medico_vigente')} />
        Apto médico vigente
      </label>

      {!readOnly && (
        <div className="flex items-end justify-end gap-2 sm:col-span-2">
          {extraActions}
          <button type="submit" className="btn-primary" disabled={isSubmitting || (!!defaultValues && !isDirty)}>
            {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} {submitLabel}
          </button>
        </div>
      )}
    </form>
  );
};
