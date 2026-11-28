import { Router } from 'express';
import { AsistenciasController } from '../controllers/asistencias.controller';
import { requireRoles } from '../middlewares/authMock.middleware';
import { AsistenciasRepository, MockCuotaSocioProvider } from '../repositories/asistencias.repository';
import { AsistenciasService } from '../services/asistencias.service';

const router = Router();

// Inyección de dependencias: para pasar a Sequelize solo cambia el repositorio.
const repository = new AsistenciasRepository();
const service = new AsistenciasService(repository, new MockCuotaSocioProvider());
const controller = new AsistenciasController(service);

// El control de acceso lo opera el staff; el socio no accede a estos endpoints.
router.use(requireRoles('ADMIN', 'STAFF'));

router.get('/', controller.list);
router.get('/:id', controller.getById);
router.post('/', controller.create);
router.patch('/:id', controller.update);
router.delete('/:id', requireRoles('ADMIN'), controller.remove);

export default router;
