import { randomUUID } from 'node:crypto';
import type { RequestHandler } from 'express';
import { pinoHttp } from 'pino-http';
import type { AppLogger } from '../../infrastructure/logger/create-logger.js';

const REQUEST_ID_HEADER = 'x-request-id';
// Limita o id aceito do cliente para não deixar quebra de linha ou texto longo entrar no log.
const ACCEPTED_REQUEST_ID = /^[\w.-]{1,64}$/;

/**
 * Registra cada requisição em JSON e garante um id para correlacionar os logs,
 * aproveitando o `X-Request-Id` do cliente quando ele tem formato seguro.
 */
export function createRequestLogger(logger: AppLogger): RequestHandler {
  return pinoHttp({
    logger,
    genReqId: (request, response) => {
      const sent = request.headers[REQUEST_ID_HEADER];
      const id = typeof sent === 'string' && ACCEPTED_REQUEST_ID.test(sent) ? sent : randomUUID();
      response.setHeader(REQUEST_ID_HEADER, id);
      return id;
    },
  });
}
