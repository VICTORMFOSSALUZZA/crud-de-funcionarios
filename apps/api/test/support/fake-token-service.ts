import type { AuthenticatedUser, TokenService } from '../../src/application/token-service.js';

/** Fake do token: `token:<id>:<username>`; qualquer outro texto é recusado como inválido. */
export class FakeTokenService implements TokenService {
  issue(user: AuthenticatedUser): string {
    return `token:${user.id}:${user.username}`;
  }

  verify(token: string): AuthenticatedUser | undefined {
    const [prefix, id, username] = token.split(':');
    if (prefix !== 'token' || !id || !username) return undefined;
    return { id, username };
  }
}
