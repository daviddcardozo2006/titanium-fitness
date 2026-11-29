import { Router } from 'express';
import { SociosController } from '../controllers/socios.controller';
import { actualizarSocioSchema, crearSocioSchema } from '../interfaces/socios.interface';
import { requireRoles } from '../middlewares/authMock.middleware';
import { validateBody } from '../middlewares/validate';
import { PlanesRepository } from '../repositories/planes.repository';
import { sociosRepository } from '../repositories/socios.repository';
import { SociosService } from '../services/socios.service';

const router = Router();

// Inyección de dependencias: para pasar a Sequelize solo cambian los repositorios.
const service = new SociosService(sociosRepository, new PlanesRepository());
const controller = new SociosController(service);

// El padrón lo administran el dueño y los profesores; dar de baja queda reservado al dueño.
router.use(requireRoles('ADMIN', 'STAFF'));

router.get('/', controller.list);
router.get('/:id', controller.getById);
router.post('/', validateBody(crearSocioSchema), controller.create);
router.patch('/:id', validateBody(actualizarSocioSchema), controller.update);
router.delete('/:id', requireRoles('ADMIN'), controller.remove);

export default router;
