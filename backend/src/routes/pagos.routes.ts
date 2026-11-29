import { Router } from 'express';
import { PagosController } from '../controllers/pagos.controller';
import { actualizarPagoSchema, registrarPagoSchema } from '../interfaces/pagos.interface';
import { requireRoles } from '../middlewares/authMock.middleware';
import { validateBody } from '../middlewares/validate';
import { MockPlanesPagosPort, MockSociosPagosPort, PagosRepository } from '../repositories/pagos.repository';
import { PagosService } from '../services/pagos.service';

const router = Router();

// Inyección de dependencias: para pasar a Sequelize solo cambian el repositorio y los puertos.
const service = new PagosService(new PagosRepository(), new MockSociosPagosPort(), new MockPlanesPagosPort());
const controller = new PagosController(service);

// La caja la operan el dueño y los profesores; anular un cobro queda reservado al dueño.
router.use(requireRoles('ADMIN', 'STAFF'));

router.get('/', controller.list);
router.get('/resumen', controller.resumen);
router.get('/:id', controller.getById);
router.post('/', validateBody(registrarPagoSchema), controller.create);
router.patch('/:id', validateBody(actualizarPagoSchema), controller.update);
router.delete('/:id', requireRoles('ADMIN'), controller.anular);

export default router;
