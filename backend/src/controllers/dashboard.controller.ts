import { Response } from 'express';
import { AuthenticatedRequest } from '../middlewares/authMock.middleware';
import { DashboardService } from '../services/dashboard.service';
import { sendSuccess } from '../utils/apiResponse';

export class DashboardController {
  constructor(private readonly service: DashboardService) {}

  summary = async (_req: AuthenticatedRequest, res: Response): Promise<void> => {
    void _req;
    sendSuccess(res, await this.service.summary());
  };
}
