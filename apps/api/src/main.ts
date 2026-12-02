import type { Server } from 'node:http';
import type { Router } from 'express';
import type { Connection } from 'mongoose';
import { DeleteEmployee } from './application/delete-employee.js';
import { GetHealthStatus } from './application/get-health-status.js';
import { GetEmployee } from './application/get-employee.js';
import { LoginUser } from './application/login-user.js';
import { ListEmployees } from './application/list-employees.js';
import { RegisterEmployee } from './application/register-employee.js';
import { UpdateEmployee } from './application/update-employee.js';
import { createApp } from './http/create-app.js';
import { createDocsRouter } from './http/docs/docs-router.js';
import { buildOpenApiDocument } from './http/docs/openapi-document.js';
import { createAuthenticate } from './http/middlewares/authenticate.js';
import {
  createLoginRateLimiter,
  DEFAULT_LOGIN_RATE_LIMIT,
} from './http/middlewares/login-rate-limiter.js';
import { createApiRouter } from './http/routes/create-api-router.js';
import { SystemClock } from './infrastructure/clock/system-clock.js';
import { ConfigError, loadConfig, type AppConfig } from './infrastructure/config/load-config.js';
import { readPackageVersion } from './infrastructure/config/read-package-version.js';
import { BcryptPasswordHasher } from './infrastructure/auth/bcrypt-password-hasher.js';
import {
  ACCESS_TOKEN_TTL_SECONDS,
  JwtTokenService,
} from './infrastructure/auth/jwt-token-service.js';
import { createLogger, type AppLogger } from './infrastructure/logger/create-logger.js';
import { MongooseEmployeeRepository } from './infrastructure/persistence/mongoose-employee-repository.js';
import { MongooseUserRepository } from './infrastructure/persistence/mongoose-user-repository.js';
import { openDatabaseConnection } from './infrastructure/persistence/open-database-connection.js';

interface RunningApi {
  server: Server;
  connection: Connection;
  logger: AppLogger;
}

/** Liga os repositórios Mongoose, os adaptadores de segurança e os casos de uso ao router da API. */
async function buildApiRouter(config: AppConfig, connection: Connection): Promise<Router> {
  const employees = new MongooseEmployeeRepository(connection);
  const users = new MongooseUserRepository(connection);
  await Promise.all([employees.ensureIndexes(), users.ensureIndexes()]);
  await employees.backfillNameSearch();
  const tokens = new JwtTokenService(config.jwtSecret, ACCESS_TOKEN_TTL_SECONDS);
  return createApiRouter({
    getHealthStatus: new GetHealthStatus(readPackageVersion()),
    registerEmployee: new RegisterEmployee(employees),
    listEmployees: new ListEmployees(employees),
    getEmployee: new GetEmployee(employees),
    updateEmployee: new UpdateEmployee(employees),
    deleteEmployee: new DeleteEmployee(employees, new SystemClock()),
    loginUser: new LoginUser(users, new BcryptPasswordHasher(), tokens),
    loginRateLimiter: createLoginRateLimiter(DEFAULT_LOGIN_RATE_LIMIT),
    authenticate: createAuthenticate(tokens),
  });
}

async function startServer(config: AppConfig): Promise<RunningApi> {
  const logger = createLogger(config.logLevel);
  const connection = await openDatabaseConnection(config.mongodbUri);
  const apiRouter = await buildApiRouter(config, connection);
  const app = createApp({
    logger,
    corsOrigins: config.corsOrigins,
    apiRouter,
    docsRouter: createDocsRouter(buildOpenApiDocument(readPackageVersion())),
    trustProxyHops: config.trustProxyHops,
  });
  const server = app.listen(config.port, () => {
    logger.info({ port: config.port }, 'API no ar');
  });
  return { server, connection, logger };
}

/** Encerra na ordem inversa da subida: para de aceitar requisições, depois fecha o banco. */
function shutdownOnSignals({ server, connection, logger }: RunningApi): void {
  for (const signal of ['SIGINT', 'SIGTERM'] as const) {
    process.once(signal, () => {
      logger.info({ signal }, 'encerrando a API');
      server.close(() => {
        void connection.close().finally(() => process.exit(0));
      });
    });
  }
}

async function main(): Promise<void> {
  try {
    shutdownOnSignals(await startServer(loadConfig()));
  } catch (error) {
    if (!(error instanceof ConfigError)) throw error;
    // Saída para uma pessoa lendo o terminal: o logger ainda não existe sem configuração válida.
    console.error(`${error.message}\nVeja apps/api/.env.example para os valores esperados.`);
    process.exit(1);
  }
}

void main();
