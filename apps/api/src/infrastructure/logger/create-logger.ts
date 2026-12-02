import pino, { type DestinationStream, type Logger } from 'pino';
import type { LogLevel } from '../config/load-config.js';

export type AppLogger = Logger;

// Credenciais nunca devem parar no log, nem quando a autenticação chegar.
const REDACTED_PATHS = ['req.headers.authorization', 'req.headers.cookie'];

/**
 * Cria o logger estruturado (JSON, uma linha por evento) usado em toda a API.
 * `destination` existe para os testes capturarem a saída; em produção segue para o stdout.
 */
export function createLogger(level: LogLevel, destination?: DestinationStream): AppLogger {
  return pino({ level, redact: REDACTED_PATHS }, destination);
}
