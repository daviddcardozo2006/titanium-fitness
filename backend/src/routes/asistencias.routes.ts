import { Router } from 'express';
import { sendSuccess } from '../utils/apiResponse';

const router = Router();

router.get('/', (_req, res) => {
  void _req;
  sendSuccess(res, [], 'Módulo asistencias pendiente de implementación');
});

export default router;
