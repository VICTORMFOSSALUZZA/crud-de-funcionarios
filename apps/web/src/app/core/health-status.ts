/** Resposta de `GET /api/health`. */
export interface HealthStatus {
  status: 'ok';
  version: string;
}
