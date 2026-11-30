import { Request, Response } from 'express';
import { PlanesService } from '../services/planes.service';
import { sendPaginated, sendSuccess } from '../utils/apiResponse';
import { parseListQueryParams } from '../utils/queryProcessor';

export class PlanesController {
  constructor(private readonly service: PlanesService) {}

  list = async (req: Request, res: Response): Promise<void> => {
    const { data, meta } = await this.service.list(parseListQueryParams(req.query));
    sendPaginated(res, data, meta);
  };

  getById = async (req: Request, res: Response): Promise<void> => {
    const plan = await this.service.getById(String(req.params.id));
    sendSuccess(res, plan);
  };
}
