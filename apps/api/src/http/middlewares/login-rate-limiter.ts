import type { RequestHandler } from 'express';
import { rateLimit } from 'express-rate-limit';
import { respondProblem } from '../respond-problem.js';

export interface LoginRateLimit {
  maxAttempts: number;
  windowMs: number;
}

/** 10 tentativas por IP a cada 15 minutos: folga para erros de digitação, caro para força bruta. */
export const DEFAULT_LOGIN_RATE_LIMIT: LoginRateLimit = { maxAttempts: 10, windowMs: 15 * 60_000 };

/**
 * Limita as tentativas de login por IP (biblioteca atrás desta função) e responde 429 em
 * problem+json quando o limite estoura. Conta também os logins certos: sem isso, quem acerta de
 * vez em quando poderia testar senhas sem fim.
 */
export function createLoginRateLimiter({ maxAttempts, windowMs }: LoginRateLimit): RequestHandler {
  return rateLimit({
    limit: maxAttempts,
    windowMs,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler: (request, response) => {
      respondProblem(request, response, 429, 'Muitas tentativas de login; aguarde alguns minutos');
    },
  });
}
