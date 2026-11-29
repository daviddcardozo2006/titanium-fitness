import { Response } from 'express';
import { LoginInput, RegisterInput } from '../interfaces/auth.interface';
import { AuthenticatedRequest } from '../middlewares/authMock.middleware';
import { AuthService } from '../services/auth.service';
import { sendSuccess } from '../utils/apiResponse';

export class AuthController {
  constructor(private readonly service: AuthService) {}

  login = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const result = await this.service.login(req.body as LoginInput);
    sendSuccess(res, result, 'Sesión iniciada correctamente');
  };

  register = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const user = await this.service.register(req.body as RegisterInput);
    sendSuccess(res, user, 'Registro creado correctamente', 201);
  };

  /** Simulado: misma respuesta exista o no el email, para no revelar cuentas. */
  forgotPassword = async (_req: AuthenticatedRequest, res: Response): Promise<void> => {
    void _req;
    sendSuccess(res, null, 'Si el email está registrado, vas a recibir las instrucciones para recuperar la contraseña');
  };

  me = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const user = await this.service.me(String(req.mockUser?.id));
    sendSuccess(res, user);
  };
}
