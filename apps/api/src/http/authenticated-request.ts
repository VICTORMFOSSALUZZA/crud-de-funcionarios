import type { Request } from 'express';
import type { AuthenticatedUser } from '../application/token-service.js';

declare module 'express-serve-static-core' {
  interface Request {
    /** Preenchido pelo middleware de autenticação; ausente nas rotas públicas. */
    authenticatedUser?: AuthenticatedUser;
  }
}

/**
 * Usuário autenticado da requisição, para uso nos controllers das rotas protegidas (por exemplo,
 * a auditoria de quem criou ou alterou um funcionário). Falha alto se a rota não passou pelo
 * middleware de autenticação, em vez de gravar um autor vazio.
 */
export function getAuthenticatedUser(request: Request): AuthenticatedUser {
  if (!request.authenticatedUser) {
    throw new Error(
      `Rota ${request.method} ${request.path} sem usuário autenticado; esperado o middleware de autenticação antes do controller`,
    );
  }
  return request.authenticatedUser;
}
