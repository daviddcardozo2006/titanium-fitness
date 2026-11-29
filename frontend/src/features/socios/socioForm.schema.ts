import { z } from 'zod';
import type { SocioPayload } from './socios.types';

/** Validación del formulario de socio (alta y edición). Las reglas de negocio, como el DNI único, las valida el backend. */
export const socioFormSchema = z.object({
  dni: z
    .string()
    .trim()
    .refine((value) => /^\d{7,8}$/.test(value.replace(/[.\s-]/g, '')), 'El DNI debe tener 7 u 8 dígitos'),
  nombre: z.string().trim().min(2, 'Ingresá el nombre'),
  apellido: z.string().trim().min(2, 'Ingresá el apellido'),
  email: z.union([z.literal(''), z.email('Ingresá un email válido')]),
  telefono: z
    .string()
    .trim()
    .refine((value) => value === '' || value.length >= 6, 'Mínimo 6 caracteres'),
  apto_medico_vigente: z.boolean(),
  plan_actual: z.string().min(1, 'Elegí un plan'),
});
export type SocioFormValues = z.infer<typeof socioFormSchema>;

export const SOCIO_FORM_VACIO: SocioFormValues = {
  dni: '',
  nombre: '',
  apellido: '',
  email: '',
  telefono: '',
  apto_medico_vigente: false,
  plan_actual: '',
};

/** Pasa los campos vacíos opcionales a `vacio` (undefined en el alta, null en la edición para borrarlos). */
export const toPayload = (values: SocioFormValues, vacio: undefined | null): SocioPayload => ({
  dni: values.dni,
  nombre: values.nombre,
  apellido: values.apellido,
  email: values.email || vacio,
  telefono: values.telefono || vacio,
  apto_medico_vigente: values.apto_medico_vigente,
  plan_actual: values.plan_actual,
});
