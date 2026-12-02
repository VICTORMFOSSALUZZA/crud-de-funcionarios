import type { Request, RequestHandler } from 'express';
import type { AuthenticatedUser, TokenService } from '../../application/token-service.js';
import { respondProblem } from '../respond-problem.js';

const BEARER_PREFIX = /^Bearer +(\S+)$/i;
const MISSING_TOKEN = 'Token de acesso ausente; envie Authorization: Bearer <token>';
const REJECTED_TOKEN = 'Token de acesso inválido ou expirado; faça login novamente';

type Outcome = { user: AuthenticatedUser } | { rejection: string };

function authenticateRequest(request: Request, tokens: TokenService): Outcome {
  const token = request.headers.authorization?.match(BEARER_PREFIX)?.[1];
  if (!token) return { rejection: MISSING_TOKEN };
  const user = tokens.verify(token);
  return user ? { user } : { rejection: REJECTED_TOKEN };
}

/**
 * Exige `Authorization: Bearer <token>` válido e deixa o usuário em `request.authenticatedUser`.
 * Ausente, malformado, adulterado ou expirado vira 401 em problem+json; o motivo exato não é
 * detalhado e o token recebido nunca aparece na resposta nem no log.
 */
export function createAuthenticate(tokens: TokenService): RequestHandler {
  return (request, response, next) => {
    const outcome = authenticateRequest(request, tokens);
    if ('rejection' in outcome) {
      response.setHeader('WWW-Authenticate', 'Bearer');
      respondProblem(request, response, 401, outcome.rejection);
      return;
    }
    request.authenticatedUser = outcome.user;
    next();
  };
}
