import { Response } from 'express';
import { ActualizarAsistenciaInput, CheckInBody, Profesor, PROFESORES } from '../interfaces/asistencias.interface';
import { AuthenticatedRequest } from '../middlewares/authMock.middleware';
import { AsistenciasService } from '../services/asistencias.service';
import { sendPaginated, sendSuccess } from '../utils/apiResponse';
import { parseListQueryParams } from '../utils/queryProcessor';

/** El profesor que registra el ingreso sale de la sesión, nunca del body. */
const profesorDeSesion = (req: AuthenticatedRequest): Profesor | undefined => {
  const nombre = req.mockUser?.name?.trim().split(/\s+/)[0]?.toLowerCase();
  return PROFESORES.find((p) => p.toLowerCase() === nombre);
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
    const body = req.body as CheckInBody;
    const created = await this.service.checkIn({ ...body, registrado_por: profesorDeSesion(req) });
    sendSuccess(res, created, 'Registro creado correctamente', 201);
  };

  /** PATCH /asistencias/:id: corrección manual de estado, método u observación. */
  update = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const updated = await this.service.update(String(req.params.id), req.body as ActualizarAsistenciaInput);
    sendSuccess(res, updated, 'Registro actualizado correctamente');
  };

  remove = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const removed = await this.service.remove(String(req.params.id));
    sendSuccess(res, removed, 'Registro eliminado correctamente');
  };
}
