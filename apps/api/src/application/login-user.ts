import type { PasswordHasher } from './password-hasher.js';
import type { TokenService } from './token-service.js';
import type { UserRepository } from './user-repository.js';

export interface LoginCredentials {
  username: string;
  password: string;
}

export interface LoginResult {
  token: string;
}

/** Mensagem única para usuário inexistente e senha errada: nunca diz qual campo falhou. */
export class InvalidCredentialsError extends Error {
  constructor() {
    super('Usuário ou senha inválidos');
    this.name = 'InvalidCredentialsError';
  }
}

/**
 * Autentica o administrador e emite o token de acesso. Sem usuário, ainda assim confere a senha
 * contra um hash descartável, para que o tempo de resposta não denuncie se o usuário existe.
 *
 * @example
 * const { token } = await loginUser.execute({ username: 'admin', password });
 */
export class LoginUser {
  private decoyHash?: Promise<string>;

  constructor(
    private readonly users: UserRepository,
    private readonly hasher: PasswordHasher,
    private readonly tokens: TokenService,
  ) {}

  async execute(credentials: LoginCredentials): Promise<LoginResult> {
    const user = await this.users.findByUsername(credentials.username);
    const hash = user?.passwordHash ?? (await this.decoy());
    const passwordMatches = await this.hasher.verify(credentials.password, hash);
    if (!user || !passwordMatches) throw new InvalidCredentialsError();
    return { token: this.tokens.issue({ id: user.id, username: user.username }) };
  }

  private decoy(): Promise<string> {
    this.decoyHash ??= this.hasher.hash('senha-descartavel');
    return this.decoyHash;
  }
}
