import { Router } from 'express';
import { AsistenciasController } from '../controllers/asistencias.controller';
import { actualizarAsistenciaSchema, checkInSchema } from '../interfaces/asistencias.interface';
import { requireRoles } from '../middlewares/authMock.middleware';
import { validateBody } from '../middlewares/validate';
import { AsistenciasRepository, SociosCuotaAdapter } from '../repositories/asistencias.repository';
import { sociosRepository } from '../repositories/socios.repository';
import { AsistenciasService } from '../services/asistencias.service';

const router = Router();

// Inyección de dependencias: para pasar a Sequelize solo cambia el repositorio.
// El check-in lee la instancia compartida del padrón (sociosRepository): ve los vencimientos que extienden los pagos.
const repository = new AsistenciasRepository();
const service = new AsistenciasService(repository, new SociosCuotaAdapter(sociosRepository));
const controller = new AsistenciasController(service);

// El control de acceso lo opera el staff; el socio no accede a estos endpoints.
router.use(requireRoles('ADMIN', 'STAFF'));

router.get('/', controller.list);
router.get('/:id', controller.getById);
router.post('/', validateBody(checkInSchema), controller.create);
router.patch('/:id', validateBody(actualizarAsistenciaSchema), controller.update);
router.delete('/:id', requireRoles('ADMIN'), controller.remove);

export default router;
