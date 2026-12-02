import { Router, type RequestHandler } from 'express';
import type { DeleteEmployee } from '../../application/delete-employee.js';
import type { GetHealthStatus } from '../../application/get-health-status.js';
import type { GetEmployee } from '../../application/get-employee.js';
import type { ListEmployees } from '../../application/list-employees.js';
import type { LoginUser } from '../../application/login-user.js';
import type { RegisterEmployee } from '../../application/register-employee.js';
import type { UpdateEmployee } from '../../application/update-employee.js';
import { createLoginController } from '../controllers/auth-controller.js';
import {
  createGetEmployeeController,
  createDeleteEmployeeController,
  createListEmployeesController,
  createRegisterEmployeeController,
  createUpdateEmployeeController,
} from '../controllers/employee-controller.js';
import { createHealthController } from '../controllers/health-controller.js';

export interface ApiRouterDependencies {
  getHealthStatus: GetHealthStatus;
  registerEmployee: RegisterEmployee;
  listEmployees: ListEmployees;
  getEmployee: GetEmployee;
  updateEmployee: UpdateEmployee;
  deleteEmployee: DeleteEmployee;
  loginUser: LoginUser;
  loginRateLimiter: RequestHandler;
  /** Protege tudo que for registrado em `/employees` depois dele, inclusive rotas futuras. */
  authenticate: RequestHandler;
}

/**
 * Router montado em `/api`. Cada nova feature registra aqui as suas rotas,
 * recebendo os casos de uso pelas dependências. Só `/health` e `/auth/login` são públicos: o
 * middleware de autenticação vem antes de qualquer rota de `/employees`, então novas rotas dessa
 * família já nascem protegidas (mantenha-as abaixo do `router.use`).
 */
export function createApiRouter(dependencies: ApiRouterDependencies): Router {
  const router = Router();
  router.get('/health', createHealthController(dependencies.getHealthStatus));
  router.post(
    '/auth/login',
    dependencies.loginRateLimiter,
    createLoginController(dependencies.loginUser),
  );
  router.use('/employees', dependencies.authenticate);
  router.get('/employees', createListEmployeesController(dependencies.listEmployees));
  router.post('/employees', createRegisterEmployeeController(dependencies.registerEmployee));
  router.get('/employees/:id', createGetEmployeeController(dependencies.getEmployee));
  router.put('/employees/:id', createUpdateEmployeeController(dependencies.updateEmployee));
  router.delete('/employees/:id', createDeleteEmployeeController(dependencies.deleteEmployee));
  return router;
}
