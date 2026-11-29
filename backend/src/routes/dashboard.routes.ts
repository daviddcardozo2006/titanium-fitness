import { Router } from 'express';
import { DashboardController } from '../controllers/dashboard.controller';
import { requireRoles } from '../middlewares/authMock.middleware';
import { sociosRepository } from '../repositories/socios.repository';
import { DashboardService } from '../services/dashboard.service';

const router = Router();

// Usa la misma instancia del padrón que /socios: un alta, una baja o un pago se ven al instante.
const controller = new DashboardController(new DashboardService(sociosRepository));

router.use(requireRoles('ADMIN', 'STAFF'));

router.get('/summary', controller.summary);

export default router;
