import jwt from 'jsonwebtoken';
import type { AuthenticatedUser, TokenService } from '../../application/token-service.js';

/** Validade do token de acesso: 1 hora; não há refresh token. */
export const ACCESS_TOKEN_TTL_SECONDS = 3600;

const ALGORITHM = 'HS256';

function isAuthenticatedUser(payload: jwt.JwtPayload): boolean {
  return typeof payload.sub === 'string' && typeof payload['username'] === 'string';
}

/**
 * Emite e verifica JWT assinados com HS256. O algoritmo é fixado na verificação para impedir
 * tokens `alg: none` ou assinados com outro algoritmo.
 */
export class JwtTokenService implements TokenService {
  constructor(
    private readonly secret: string,
    private readonly ttlSeconds: number,
  ) {}

  issue(user: AuthenticatedUser): string {
    return jwt.sign({ username: user.username }, this.secret, {
      algorithm: ALGORITHM,
      subject: user.id,
      expiresIn: this.ttlSeconds,
    });
  }

  verify(token: string): AuthenticatedUser | undefined {
    try {
      const payload = jwt.verify(token, this.secret, { algorithms: [ALGORITHM] });
      if (typeof payload === 'string' || !isAuthenticatedUser(payload)) return undefined;
      return { id: String(payload.sub), username: String(payload['username']) };
    } catch {
      // Expirado, adulterado ou malformado: para o chamador tudo isso é "não autenticado".
      return undefined;
    }
  }
}
