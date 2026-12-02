import type { Express, Router } from 'express';
import { DeleteEmployee } from '../../src/application/delete-employee.js';
import { GetHealthStatus } from '../../src/application/get-health-status.js';
import { GetEmployee } from '../../src/application/get-employee.js';
import { ListEmployees } from '../../src/application/list-employees.js';
import { LoginUser } from '../../src/application/login-user.js';
import { RegisterEmployee } from '../../src/application/register-employee.js';
import { UpdateEmployee } from '../../src/application/update-employee.js';
import { createApp } from '../../src/http/create-app.js';
import { createDocsRouter } from '../../src/http/docs/docs-router.js';
import { buildOpenApiDocument } from '../../src/http/docs/openapi-document.js';
import { createAuthenticate } from '../../src/http/middlewares/authenticate.js';
import { createLoginRateLimiter } from '../../src/http/middlewares/login-rate-limiter.js';
import { createApiRouter } from '../../src/http/routes/create-api-router.js';
import {
  ACCESS_TOKEN_TTL_SECONDS,
  JwtTokenService,
} from '../../src/infrastructure/auth/jwt-token-service.js';
import { createLogger } from '../../src/infrastructure/logger/create-logger.js';
import { FixedClock } from './fixed-clock.js';
import { createFakeAuthentication } from './fake-authentication.js';
import { FakePasswordHasher } from './fake-password-hasher.js';
import { InMemoryEmployeeRepository } from './in-memory-employee-repository.js';
import { InMemoryLogSink } from './in-memory-log-sink.js';
import { InMemoryUserRepository } from './in-memory-user-repository.js';

export const TEST_VERSION = '9.9.9';
export const ALLOWED_ORIGIN = 'http://localhost:4200';
export const TEST_JWT_SECRET = 'segredo-de-teste-com-mais-de-32-caracteres';

export interface TestAppOptions {
  /** Usa o middleware de autenticação de verdade (token obrigatório) em vez do fake que aprova tudo. */
  realAuthentication?: boolean;
  /** Tentativas de login por janela; o padrão é alto para não atrapalhar testes com vários logins. */
  loginMaxAttempts?: number;
}

export interface TestApp {
  app: Express;
  logs: InMemoryLogSink;
  employees: InMemoryEmployeeRepository;
  users: InMemoryUserRepository;
  hasher: FakePasswordHasher;
  tokens: JwtTokenService;
  /** Router de `/api` sem a documentação; o teste de contrato lê as rotas dele. */
  apiRouter: Router;
}

/**
 * Monta a aplicação com fakes; `extendRouter` permite registrar rotas extras só para o teste.
 * Por padrão toda requisição chega autenticada (`TEST_USER`), então `request(app).get('/api/employees')`
 * funciona sem token; passe `{ realAuthentication: true }` para testar a autenticação em si.
 */
export function buildTestApp(
  extendRouter: (router: Router) => void = () => undefined,
  options: TestAppOptions = {},
): TestApp {
  const logs = new InMemoryLogSink();
  const employees = new InMemoryEmployeeRepository();
  const users = new InMemoryUserRepository();
  const hasher = new FakePasswordHasher();
  const tokens = new JwtTokenService(TEST_JWT_SECRET, ACCESS_TOKEN_TTL_SECONDS);
  const apiRouter = createApiRouter({
    getHealthStatus: new GetHealthStatus(TEST_VERSION),
    registerEmployee: new RegisterEmployee(employees),
    listEmployees: new ListEmployees(employees),
    getEmployee: new GetEmployee(employees),
    updateEmployee: new UpdateEmployee(employees),
    deleteEmployee: new DeleteEmployee(employees, new FixedClock()),
    loginUser: new LoginUser(users, hasher, tokens),
    loginRateLimiter: createLoginRateLimiter({
      maxAttempts: options.loginMaxAttempts ?? 1000,
      windowMs: 60_000,
    }),
    authenticate: options.realAuthentication
      ? createAuthenticate(tokens)
      : createFakeAuthentication(),
  });
  extendRouter(apiRouter);
  const app = createApp({
    logger: createLogger('info', logs),
    corsOrigins: [ALLOWED_ORIGIN],
    apiRouter,
    docsRouter: createDocsRouter(buildOpenApiDocument(TEST_VERSION)),
  });
  return { app, logs, employees, users, hasher, tokens, apiRouter };
}
