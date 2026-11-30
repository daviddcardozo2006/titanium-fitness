import { Router } from 'express';
import { PlanesController } from '../controllers/planes.controller';
import { requireRoles } from '../middlewares/authMock.middleware';
import { PlanesRepository } from '../repositories/planes.repository';
import { PlanesService } from '../services/planes.service';

const router = Router();

const controller = new PlanesController(new PlanesService(new PlanesRepository()));

// Los socios también consultan los planes vigentes desde su portal.
router.use(requireRoles('ADMIN', 'STAFF', 'SOCIO'));

router.get('/', controller.list);
router.get('/:id', controller.getById);

export default router;
