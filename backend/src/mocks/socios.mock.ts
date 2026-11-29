import { Profesor } from '../interfaces/asistencias.interface';
import { SocioAttributes } from '../interfaces/socios.interface';
import { diasDesdeHoy } from '../utils/fechas';

interface SocioSeed {
  id: string;
  nombre: string;
  apellido: string;
  dni: string;
  /** Días hasta el vencimiento respecto de hoy (negativo = ya vencida). */
  diasParaVencer: number;
  plan_actual: string;
  email: string;
  telefono: string;
  /** Antigüedad en días. */
  antiguedad: number;
  apto_medico_vigente: boolean;
  created_by: Profesor;
  activo?: boolean;
}

/**
 * Padrón único del sistema: socios "1" a "25" con los mismos nombres completos, DNI y vencimientos que
 * sociosCuotaMock (asistencias) y planes coherentes con los cobros de pagos.mock.ts.
 * El socio 1 es la cuenta socio@titanium.com y el 22 está dado de baja.
 */
const seeds: SocioSeed[] = [
  { id: '1', nombre: 'Martín', apellido: 'Gómez', dni: '30123456', diasParaVencer: 12, plan_actual: '1', email: 'socio@titanium.com', telefono: '381-4512301', antiguedad: 400, apto_medico_vigente: true, created_by: 'Fer' },
  { id: '2', nombre: 'Lucía', apellido: 'Fernández', dni: '31234567', diasParaVencer: 20, plan_actual: '2', email: 'lucia.fernandez@gmail.com', telefono: '381-4512302', antiguedad: 320, apto_medico_vigente: true, created_by: 'Lauti' },
  { id: '3', nombre: 'Joaquín', apellido: 'Pérez', dni: '32345678', diasParaVencer: 8, plan_actual: '1', email: 'joaquin.perez@gmail.com', telefono: '381-4512303', antiguedad: 250, apto_medico_vigente: true, created_by: 'Ale' },
  { id: '4', nombre: 'Camila', apellido: 'Rodríguez', dni: '33456789', diasParaVencer: 25, plan_actual: '1', email: 'camila.rodriguez@gmail.com', telefono: '381-4512304', antiguedad: 210, apto_medico_vigente: true, created_by: 'Fer' },
  { id: '5', nombre: 'Santiago', apellido: 'López', dni: '34567890', diasParaVencer: 15, plan_actual: '2', email: 'santiago.lopez@gmail.com', telefono: '381-4512305', antiguedad: 190, apto_medico_vigente: false, created_by: 'Lauti' },
  { id: '6', nombre: 'Valentina', apellido: 'Martínez', dni: '35678901', diasParaVencer: 3, plan_actual: '1', email: 'valentina.martinez@gmail.com', telefono: '381-4512306', antiguedad: 175, apto_medico_vigente: true, created_by: 'Fer' },
  { id: '7', nombre: 'Facundo', apellido: 'Sosa', dni: '36789012', diasParaVencer: 18, plan_actual: '2', email: 'facundo.sosa@gmail.com', telefono: '381-4512307', antiguedad: 160, apto_medico_vigente: true, created_by: 'Fer' },
  { id: '8', nombre: 'Agustina', apellido: 'Díaz', dni: '37890123', diasParaVencer: 10, plan_actual: '1', email: 'agustina.diaz@gmail.com', telefono: '381-4512308', antiguedad: 150, apto_medico_vigente: true, created_by: 'Lauti' },
  { id: '9', nombre: 'Nicolás', apellido: 'Romero', dni: '38901234', diasParaVencer: 2, plan_actual: '2', email: 'nicolas.romero@gmail.com', telefono: '381-4512309', antiguedad: 140, apto_medico_vigente: true, created_by: 'Ale' },
  { id: '10', nombre: 'Florencia', apellido: 'Acosta', dni: '39012345', diasParaVencer: 28, plan_actual: '1', email: 'florencia.acosta@gmail.com', telefono: '381-4512310', antiguedad: 130, apto_medico_vigente: true, created_by: 'Fer' },
  { id: '11', nombre: 'Matías', apellido: 'Benítez', dni: '40123456', diasParaVencer: 22, plan_actual: '1', email: 'matias.benitez@gmail.com', telefono: '381-4512311', antiguedad: 120, apto_medico_vigente: false, created_by: 'Lauti' },
  { id: '12', nombre: 'Julieta', apellido: 'Herrera', dni: '41234567', diasParaVencer: 6, plan_actual: '2', email: 'julieta.herrera@gmail.com', telefono: '381-4512312', antiguedad: 110, apto_medico_vigente: true, created_by: 'Ale' },
  { id: '13', nombre: 'Tomás', apellido: 'Medina', dni: '29345678', diasParaVencer: 4, plan_actual: '1', email: 'tomas.medina@gmail.com', telefono: '381-4512313', antiguedad: 100, apto_medico_vigente: true, created_by: 'Fer' },
  { id: '14', nombre: 'Sofía', apellido: 'Castro', dni: '28456789', diasParaVencer: 1, plan_actual: '2', email: 'sofia.castro@gmail.com', telefono: '381-4512314', antiguedad: 95, apto_medico_vigente: true, created_by: 'Lauti' },
  { id: '15', nombre: 'Lautaro', apellido: 'Ruiz', dni: '27567890', diasParaVencer: 0, plan_actual: '1', email: 'lautaro.ruiz@gmail.com', telefono: '381-4512315', antiguedad: 90, apto_medico_vigente: true, created_by: 'Fer' },
  { id: '16', nombre: 'Micaela', apellido: 'Torres', dni: '42345678', diasParaVencer: -1, plan_actual: '1', email: 'micaela.torres@gmail.com', telefono: '381-4512316', antiguedad: 85, apto_medico_vigente: true, created_by: 'Fer' },
  { id: '17', nombre: 'Bruno', apellido: 'Giménez', dni: '43456789', diasParaVencer: -3, plan_actual: '2', email: 'bruno.gimenez@gmail.com', telefono: '381-4512317', antiguedad: 80, apto_medico_vigente: false, created_by: 'Lauti' },
  { id: '18', nombre: 'Rocío', apellido: 'Álvarez', dni: '44567890', diasParaVencer: -5, plan_actual: '1', email: 'rocio.alvarez@gmail.com', telefono: '381-4512318', antiguedad: 75, apto_medico_vigente: true, created_by: 'Ale' },
  { id: '19', nombre: 'Ezequiel', apellido: 'Molina', dni: '26678901', diasParaVencer: -8, plan_actual: '2', email: 'ezequiel.molina@gmail.com', telefono: '381-4512319', antiguedad: 70, apto_medico_vigente: true, created_by: 'Fer' },
  { id: '20', nombre: 'Carolina', apellido: 'Silva', dni: '25789012', diasParaVencer: -15, plan_actual: '1', email: 'carolina.silva@gmail.com', telefono: '381-4512320', antiguedad: 65, apto_medico_vigente: true, created_by: 'Lauti' },
  { id: '21', nombre: 'Gonzalo', apellido: 'Vega', dni: '24890123', diasParaVencer: -30, plan_actual: '2', email: 'gonzalo.vega@gmail.com', telefono: '381-4512321', antiguedad: 60, apto_medico_vigente: false, created_by: 'Fer' },
  { id: '22', nombre: 'Paula', apellido: 'Ríos', dni: '23901234', diasParaVencer: -60, plan_actual: '4', email: 'paula.rios@gmail.com', telefono: '381-4512322', antiguedad: 300, apto_medico_vigente: false, created_by: 'Fer', activo: false },
  { id: '23', nombre: 'Franco', apellido: 'Navarro', dni: '45012345', diasParaVencer: 9, plan_actual: '1', email: 'franco.navarro@gmail.com', telefono: '381-4512323', antiguedad: 45, apto_medico_vigente: true, created_by: 'Lauti' },
  { id: '24', nombre: 'Daniela', apellido: 'Ortiz', dni: '36123987', diasParaVencer: 14, plan_actual: '2', email: 'daniela.ortiz@gmail.com', telefono: '381-4512324', antiguedad: 30, apto_medico_vigente: true, created_by: 'Ale' },
  { id: '25', nombre: 'Ramiro', apellido: 'Luna', dni: '37234876', diasParaVencer: 30, plan_actual: '4', email: 'ramiro.luna@gmail.com', telefono: '381-4512325', antiguedad: 20, apto_medico_vigente: true, created_by: 'Fer' },
];

/** Se arma al iniciar el servidor: las fechas son relativas a hoy (los estados no quedan desactualizados). */
export const buildSociosMock = (hoy: Date = new Date()): SocioAttributes[] =>
  seeds.map((seed) => {
    const alta = `${diasDesdeHoy(-seed.antiguedad, hoy)}T12:00:00.000Z`;
    return {
      id: seed.id,
      dni: seed.dni,
      nombre: seed.nombre,
      apellido: seed.apellido,
      email: seed.email,
      telefono: seed.telefono,
      apto_medico_vigente: seed.apto_medico_vigente,
      fecha_vencimiento: diasDesdeHoy(seed.diasParaVencer, hoy),
      plan_actual: seed.plan_actual,
      activo: seed.activo !== false,
      created_by: seed.created_by,
      created_at: alta,
      updated_at: alta,
    };
  });

export const sociosMock: SocioAttributes[] = buildSociosMock();
