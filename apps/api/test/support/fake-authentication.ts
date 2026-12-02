import type { RequestHandler } from 'express';
import type { AuthenticatedUser } from '../../src/application/token-service.js';

export const TEST_USER: AuthenticatedUser = { id: 'user-test', username: 'tester' };

/**
 * Autenticação de mentira para os testes de rota de funcionário: toda requisição já chega como
 * `TEST_USER`, sem token. Os testes de autenticação usam o middleware real (`realAuthentication`).
 */
export function createFakeAuthentication(user: AuthenticatedUser = TEST_USER): RequestHandler {
  return (request, _response, next) => {
    request.authenticatedUser = user;
    next();
  };
}
