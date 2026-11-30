import { Router } from 'express';
import { SociosController } from '../controllers/socios.controller';
import { actualizarSocioSchema, crearSocioSchema } from '../interfaces/socios.interface';
import { requireRoles } from '../middlewares/authMock.middleware';
import { validateBody } from '../middlewares/validate';
import { AuthRepository } from '../repositories/auth.repository';
import { PlanesRepository } from '../repositories/planes.repository';
import { sociosRepository } from '../repositories/socios.repository';
import { SociosService } from '../services/socios.service';

const router = Router();

// Inyección de dependencias: para pasar a Sequelize solo cambian los repositorios.
const service = new SociosService(sociosRepository, new PlanesRepository());
const usuarios = new AuthRepository();
const controller = new SociosController(service, {
  socioIdDeUsuario: async (usuarioId) => (await usuarios.findById(usuarioId))?.socio_id ?? null,
});

// El padrón lo administran el dueño y los profesores; dar de baja queda reservado al dueño.
// El socio solo consulta su propia ficha desde el portal.
const staff = requireRoles('ADMIN', 'STAFF');

router.get('/', staff, controller.list);
router.get('/:id', requireRoles('ADMIN', 'STAFF', 'SOCIO'), controller.getById);
router.post('/', staff, validateBody(crearSocioSchema), controller.create);
router.patch('/:id', staff, validateBody(actualizarSocioSchema), controller.update);
router.delete('/:id', requireRoles('ADMIN'), controller.remove);

export default router;
