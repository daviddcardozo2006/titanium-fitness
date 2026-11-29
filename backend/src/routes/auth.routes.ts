import { Router } from 'express';
import { AuthController } from '../controllers/auth.controller';
import { forgotPasswordSchema, loginSchema, registerSchema } from '../interfaces/auth.interface';
import { requireRoles } from '../middlewares/authMock.middleware';
import { validateBody } from '../middlewares/validate';
import { AuthRepository } from '../repositories/auth.repository';
import { AuthService } from '../services/auth.service';

const router = Router();

const controller = new AuthController(new AuthService(new AuthRepository()));

router.post('/login', validateBody(loginSchema), controller.login);
router.post('/register', validateBody(registerSchema), controller.register);
router.post('/forgot-password', validateBody(forgotPasswordSchema), controller.forgotPassword);
router.get('/me', requireRoles('ADMIN', 'STAFF', 'SOCIO'), controller.me);

export default router;
