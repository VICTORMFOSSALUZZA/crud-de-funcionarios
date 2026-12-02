import cors from 'cors';
import express, { type Express, type Router } from 'express';
import helmet from 'helmet';
import type { AppLogger } from '../infrastructure/logger/create-logger.js';
import { DOCS_PATH } from './docs/docs-router.js';
import { errorHandler } from './middlewares/error-handler.js';
import { notFoundHandler } from './middlewares/not-found-handler.js';
import { createRequestLogger } from './middlewares/request-logger.js';

export interface AppDependencies {
  logger: AppLogger;
  corsOrigins: string[];
  apiRouter: Router;
  /** Documentação pública (Swagger UI), montada em `DOCS_PATH` antes da API. */
  docsRouter?: Router;
  /** Proxies confiáveis à frente da API (Nginx = 1); sem isso o IP do cliente seria o do proxy. */
  trustProxyHops?: number;
}

/** Monta o Express sem abrir porta, para os testes usarem Supertest; o `main.ts` liga o resto. */
export function createApp(dependencies: AppDependencies): Express {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', dependencies.trustProxyHops ?? 0);
  app.use(createRequestLogger(dependencies.logger));
  app.use(helmet());
  app.use(cors({ origin: dependencies.corsOrigins }));
  app.use(express.json({ limit: '100kb' }));
  if (dependencies.docsRouter) app.use(DOCS_PATH, dependencies.docsRouter);
  app.use('/api', dependencies.apiRouter);
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
