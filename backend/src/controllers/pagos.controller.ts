import { Response } from 'express';
import { Profesor, PROFESORES } from '../interfaces/asistencias.interface';
import { ActualizarPagoInput, RegistrarPagoBody } from '../interfaces/pagos.interface';
import { AuthenticatedRequest } from '../middlewares/authMock.middleware';
import { PagosService } from '../services/pagos.service';
import { sendPaginated, sendSuccess } from '../utils/apiResponse';
import { parseListQueryParams } from '../utils/queryProcessor';

/** El profesor que cobra sale de la sesión, nunca del body. */
const profesorDeSesion = (req: AuthenticatedRequest): Profesor | undefined => {
  const nombre = req.mockUser?.name?.trim().split(/\s+/)[0]?.toLowerCase();
  return PROFESORES.find((p) => p.toLowerCase() === nombre);
};

export class PagosController {
  constructor(private readonly service: PagosService) {}

  list = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const { data, meta } = await this.service.list(parseListQueryParams(req.query));
    sendPaginated(res, data, meta);
  };

  resumen = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const resumen = await this.service.resumen(parseListQueryParams(req.query));
    sendSuccess(res, resumen);
  };

  getById = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const pago = await this.service.getById(String(req.params.id));
    sendSuccess(res, pago);
  };

  create = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const body = req.body as RegistrarPagoBody;
    const pago = await this.service.registrar({ ...body, registrado_por: profesorDeSesion(req) });
    sendSuccess(res, pago, 'Registro creado correctamente', 201);
  };

  update = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const pago = await this.service.actualizar(String(req.params.id), req.body as ActualizarPagoInput);
    sendSuccess(res, pago, 'Registro actualizado correctamente');
  };

  /** DELETE /pagos/:id: anulación lógica. El motivo puede venir en el body o como ?motivo=. */
  anular = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const motivo = req.body?.motivo ?? req.query.motivo;
    const pago = await this.service.anular(String(req.params.id), typeof motivo === 'string' ? motivo : undefined);
    sendSuccess(res, pago, 'Pago anulado correctamente');
  };
}
