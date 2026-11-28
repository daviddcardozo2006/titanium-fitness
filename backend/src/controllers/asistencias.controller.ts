import { Response } from 'express';
import { AsistenciaUpdateAttributes, Profesor, PROFESORES } from '../interfaces/asistencias.interface';
import { AuthenticatedRequest } from '../middlewares/authMock.middleware';
import { AsistenciasService } from '../services/asistencias.service';
import { sendPaginated, sendSuccess } from '../utils/apiResponse';
import { parseListQueryParams } from '../utils/queryProcessor';

/** Lee el profesor desde el body o, si no viene, desde el nombre de la sesión simulada. */
const resolveProfesor = (req: AuthenticatedRequest): Profesor | undefined => {
  const fromBody = req.body?.registrado_por as Profesor | undefined;
  if (fromBody) return fromBody;

  const sessionName = req.mockUser?.name?.trim().split(/\s+/)[0]?.toLowerCase();
  return PROFESORES.find((p) => p.toLowerCase() === sessionName);
};

export class AsistenciasController {
  constructor(private readonly service: AsistenciasService) {}

  list = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const { data, meta } = await this.service.list(parseListQueryParams(req.query));
    sendPaginated(res, data, meta);
  };

  getById = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const asistencia = await this.service.getById(String(req.params.id));
    sendSuccess(res, asistencia);
  };

  /** POST /asistencias: ejecuta el check-in y devuelve el registro (HABILITADO, EN_GRACIA o DENEGADO). */
  create = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const created = await this.service.checkIn({
      dni: req.body?.dni,
      metodo_validacion: req.body?.metodo_validacion ?? 'DNI',
      registrado_por: resolveProfesor(req) as Profesor,
      observacion: req.body?.observacion,
    });
    sendSuccess(res, created, 'Registro creado correctamente', 201);
  };

  update = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const body = (req.body ?? {}) as AsistenciaUpdateAttributes;
    const updated = await this.service.update(String(req.params.id), {
      estado_cuota_al_ingresar: body.estado_cuota_al_ingresar,
      metodo_validacion: body.metodo_validacion,
      registrado_por: body.registrado_por,
      observacion: body.observacion,
    });
    sendSuccess(res, updated, 'Registro actualizado correctamente');
  };

  remove = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const removed = await this.service.remove(String(req.params.id));
    sendSuccess(res, removed, 'Registro eliminado correctamente');
  };
}
