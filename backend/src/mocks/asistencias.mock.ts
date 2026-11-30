import {
  AsistenciaAttributes,
  EstadoCuotaAlIngresar,
  MetodoValidacion,
  Profesor,
} from '../interfaces/asistencias.interface';

interface SocioMock {
  id: string;
  nombre: string;
  dni: string;
  /** Días hasta el vencimiento respecto de hoy (negativo = ya vencida). */
  diasParaVencer: number;
  activo?: boolean;
}

/**
 * Socios "1" a "25" (mismos IDs que socios.mock.ts de David).
 * Los vencimientos se calculan respecto de HOY para que los casos de prueba
 * (habilitado, en gracia, denegado) sigan funcionando sin importar la fecha.
 */
export const sociosCuotaMock: SocioMock[] = [
  { id: '1', nombre: 'Martín Gómez', dni: '30123456', diasParaVencer: 12 },
  { id: '2', nombre: 'Lucía Fernández', dni: '31234567', diasParaVencer: 20 },
  { id: '3', nombre: 'Joaquín Pérez', dni: '32345678', diasParaVencer: 8 },
  { id: '4', nombre: 'Camila Rodríguez', dni: '33456789', diasParaVencer: 25 },
  { id: '5', nombre: 'Santiago López', dni: '34567890', diasParaVencer: 15 },
  { id: '6', nombre: 'Valentina Martínez', dni: '35678901', diasParaVencer: 3 },
  { id: '7', nombre: 'Facundo Sosa', dni: '36789012', diasParaVencer: 18 },
  { id: '8', nombre: 'Agustina Díaz', dni: '37890123', diasParaVencer: 10 },
  { id: '9', nombre: 'Nicolás Romero', dni: '38901234', diasParaVencer: 2 },
  { id: '10', nombre: 'Florencia Acosta', dni: '39012345', diasParaVencer: 28 },
  { id: '11', nombre: 'Matías Benítez', dni: '40123456', diasParaVencer: 22 },
  { id: '12', nombre: 'Julieta Herrera', dni: '41234567', diasParaVencer: 6 },
  { id: '13', nombre: 'Tomás Medina', dni: '29345678', diasParaVencer: 4 },
  { id: '14', nombre: 'Sofía Castro', dni: '28456789', diasParaVencer: 1 },
  { id: '15', nombre: 'Lautaro Ruiz', dni: '27567890', diasParaVencer: 0 },
  { id: '16', nombre: 'Micaela Torres', dni: '42345678', diasParaVencer: -1 },
  { id: '17', nombre: 'Bruno Giménez', dni: '43456789', diasParaVencer: -3 },
  { id: '18', nombre: 'Rocío Álvarez', dni: '44567890', diasParaVencer: -5 },
  { id: '19', nombre: 'Ezequiel Molina', dni: '26678901', diasParaVencer: -8 },
  { id: '20', nombre: 'Carolina Silva', dni: '25789012', diasParaVencer: -15 },
  { id: '21', nombre: 'Gonzalo Vega', dni: '24890123', diasParaVencer: -30 },
  { id: '22', nombre: 'Paula Ríos', dni: '23901234', diasParaVencer: -60, activo: false },
  { id: '23', nombre: 'Franco Navarro', dni: '45012345', diasParaVencer: 9 },
  { id: '24', nombre: 'Daniela Ortiz', dni: '36123987', diasParaVencer: 14 },
  { id: '25', nombre: 'Ramiro Luna', dni: '37234876', diasParaVencer: 30 },
];

const socioById = (id: string): SocioMock => {
  const socio = sociosCuotaMock.find((s) => s.id === id);
  if (!socio) throw new Error(`Socio mock inexistente: ${id}`);
  return socio;
};

let nextId = 1;

/** Hora local de Argentina (UTC-3) → ISO UTC. */
const registro = (
  socioId: string,
  fechaLocal: string,
  estado: EstadoCuotaAlIngresar,
  metodo: MetodoValidacion,
  profe: Profesor,
  observacion: string | null = null,
): AsistenciaAttributes => {
  const socio = socioById(socioId);
  const iso = new Date(`${fechaLocal}-03:00`).toISOString();
  return {
    id: String(nextId++),
    socio_id: socio.id,
    socio_nombre: socio.nombre,
    socio_dni: socio.dni,
    fecha_hora_ingreso: iso,
    estado_cuota_al_ingresar: estado,
    metodo_validacion: metodo,
    registrado_por: profe,
    observacion,
    created_at: iso,
  };
};

const AP = 'Doble ingreso detectado (Anti-Passback)';

/**
 * 30 ingresos de la semana del lun 23 al vie 27/11/2026, respetando los turnos:
 * mañana Fer, tarde Lauti, noche Fer (lun y mié) y Ale (mar, jue y vie).
 */
export const asistenciasMock: AsistenciaAttributes[] = [
  registro('1', '2026-11-23T08:10:00', 'HABILITADO', 'DNI', 'Fer'),
  registro('2', '2026-11-23T09:05:00', 'HABILITADO', 'QR', 'Fer'),
  registro('16', '2026-11-23T09:40:00', 'EN_GRACIA', 'DNI', 'Fer', 'Cuota vencida hace 1 día: recordar pago'),
  registro('3', '2026-11-23T15:00:00', 'HABILITADO', 'DNI', 'Lauti'),
  registro('6', '2026-11-23T17:30:00', 'HABILITADO', 'QR', 'Lauti', 'Cuota por vencer en 5 días'),
  registro('19', '2026-11-23T18:10:00', 'DENEGADO', 'DNI', 'Lauti', 'Cuota vencida hace 9 días'),
  registro('4', '2026-11-23T19:30:00', 'HABILITADO', 'QR', 'Fer'),
  registro('4', '2026-11-23T19:50:00', 'DENEGADO', 'DNI', 'Fer', AP),
  registro('7', '2026-11-24T08:30:00', 'HABILITADO', 'DNI', 'Fer'),
  registro('11', '2026-11-24T10:15:00', 'HABILITADO', 'QR', 'Fer'),
  registro('17', '2026-11-24T11:00:00', 'EN_GRACIA', 'DNI', 'Fer', 'Cuota vencida hace 2 días: recordar pago'),
  registro('5', '2026-11-24T16:20:00', 'HABILITADO', 'DNI', 'Lauti'),
  registro('20', '2026-11-24T17:45:00', 'DENEGADO', 'QR', 'Lauti', 'Cuota vencida hace 14 días'),
  registro('8', '2026-11-24T20:00:00', 'HABILITADO', 'DNI', 'Ale'),
  registro('12', '2026-11-24T20:30:00', 'HABILITADO', 'QR', 'Ale'),
  registro('22', '2026-11-24T21:15:00', 'DENEGADO', 'DNI', 'Ale', 'Socio inactivo'),
  registro('1', '2026-11-25T08:00:00', 'HABILITADO', 'QR', 'Fer'),
  registro('9', '2026-11-25T09:20:00', 'HABILITADO', 'DNI', 'Fer', 'Cuota por vencer en 2 días'),
  registro('13', '2026-11-25T15:45:00', 'HABILITADO', 'DNI', 'Lauti'),
  registro('18', '2026-11-25T16:10:00', 'EN_GRACIA', 'QR', 'Lauti', 'Cuota vencida hace 4 días: recordar pago'),
  registro('13', '2026-11-25T16:25:00', 'DENEGADO', 'QR', 'Lauti', AP),
  registro('10', '2026-11-25T19:15:00', 'HABILITADO', 'DNI', 'Fer'),
  registro('21', '2026-11-25T20:40:00', 'DENEGADO', 'DNI', 'Fer', 'Cuota vencida hace 27 días'),
  registro('14', '2026-11-26T08:45:00', 'HABILITADO', 'QR', 'Fer'),
  registro('2', '2026-11-26T10:00:00', 'HABILITADO', 'DNI', 'Fer'),
  registro('15', '2026-11-26T17:00:00', 'HABILITADO', 'DNI', 'Lauti'),
  registro('23', '2026-11-26T20:10:00', 'HABILITADO', 'QR', 'Ale'),
  registro('24', '2026-11-27T09:30:00', 'HABILITADO', 'DNI', 'Fer'),
  registro('16', '2026-11-27T16:40:00', 'DENEGADO', 'DNI', 'Lauti', 'Cuota vencida hace 7 días'),
  registro('25', '2026-11-27T20:20:00', 'HABILITADO', 'QR', 'Ale'),
];
