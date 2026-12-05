import { Response } from 'express';
import { Profesor, PROFESORES } from '../interfaces/asistencias.interface';
import { ActualizarSocioInput, CrearSocioBody, ICuentasSocioPort } from '../interfaces/socios.interface';
import { AuthenticatedRequest } from '../middlewares/auth.middleware';
import { SociosService } from '../services/socios.service';
import { sendPaginated, sendSuccess } from '../utils/apiResponse';
import { parseListQueryParams } from '../utils/queryProcessor';

/** El profesor que da el alta sale de la sesión, nunca del body. */
const profesorDeSesion = (req: AuthenticatedRequest): Profesor | undefined => {
  const nombre = req.sessionUser?.name?.trim().split(/\s+/)[0]?.toLowerCase();
  return PROFESORES.find((p) => p.toLowerCase() === nombre);
};

export class SociosController {
  constructor(
    private readonly service: SociosService,
    private readonly cuentas: ICuentasSocioPort,
  ) {}

  list = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const { data, meta } = await this.service.list(parseListQueryParams(req.query));
    sendPaginated(res, data, meta);
  };

  /** Admin y staff ven cualquier ficha; un SOCIO solo la suya (portal). */
  getById = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const id = String(req.params.id);
    const socio =
      req.sessionUser?.role === 'SOCIO'
        ? await this.service.getPropio(id, await this.cuentas.socioIdDeUsuario(req.sessionUser.id))
        : await this.service.getById(id);
    sendSuccess(res, socio);
  };

  create = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const body = req.body as CrearSocioBody;
    const socio = await this.service.crear({ ...body, created_by: profesorDeSesion(req) });
    sendSuccess(res, socio, 'Registro creado correctamente', 201);
  };

  update = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const socio = await this.service.actualizar(String(req.params.id), req.body as ActualizarSocioInput);
    sendSuccess(res, socio, 'Registro actualizado correctamente');
  };

  /** DELETE /socios/:id: baja lógica (estado INACTIVO). */
  remove = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const socio = await this.service.darDeBaja(String(req.params.id));
    sendSuccess(res, socio, 'Socio dado de baja correctamente');
  };
}
