/** Quem está autenticado numa requisição; é o que o token carrega. */
export interface AuthenticatedUser {
  id: string;
  username: string;
}

/** Porta do token de acesso, para a regra de negócio e o HTTP não conhecerem a biblioteca de JWT. */
export interface TokenService {
  issue(user: AuthenticatedUser): string;
  /** `undefined` para token malformado, adulterado ou expirado. */
  verify(token: string): AuthenticatedUser | undefined;
}
