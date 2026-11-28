import { Router } from 'express';
import { sendSuccess } from '../utils/apiResponse';
import asistenciasRoutes from './asistencias.routes';
import authRoutes from './auth.routes';
import dashboardRoutes from './dashboard.routes';
import pagosRoutes from './pagos.routes';
import planesRoutes from './planes.routes';
import sociosRoutes from './socios.routes';

const apiRouter = Router();

apiRouter.get('/health', (_req, res) => {
  void _req;
  sendSuccess(res, { status: 'ok', timestamp: new Date().toISOString() });
});

apiRouter.use('/auth', authRoutes);
apiRouter.use('/dashboard', dashboardRoutes);
apiRouter.use('/planes', planesRoutes);
apiRouter.use('/socios', sociosRoutes);
apiRouter.use('/pagos', pagosRoutes);
apiRouter.use('/asistencias', asistenciasRoutes);

export { apiRouter };
