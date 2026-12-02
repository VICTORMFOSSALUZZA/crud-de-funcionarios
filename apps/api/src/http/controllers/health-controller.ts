import type { RequestHandler } from 'express';
import type { GetHealthStatus } from '../../application/get-health-status.js';

/** Cria o handler de `GET /health`, delegando ao caso de uso. */
export function createHealthController(getHealthStatus: GetHealthStatus): RequestHandler {
  return (_request, response) => {
    response.json(getHealthStatus.execute());
  };
}
