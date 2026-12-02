import type { PasswordHasher } from '../application/password-hasher.js';
import type { UserRepository } from '../application/user-repository.js';
import type { AdminCredentials } from '../infrastructure/config/load-config.js';

export interface AdminSeedResult {
  created: boolean;
}

/**
 * Garante o administrador do sistema, a partir das credenciais do ambiente. Se o usuário já
 * existe nada muda (inclusive a senha), então o seed pode rodar quantas vezes for preciso.
 */
export class SeedAdminUser {
  constructor(
    private readonly users: UserRepository,
    private readonly hasher: PasswordHasher,
    private readonly credentials: AdminCredentials,
  ) {}

  async execute(): Promise<AdminSeedResult> {
    const existing = await this.users.findByUsername(this.credentials.username);
    if (existing) return { created: false };
    const passwordHash = await this.hasher.hash(this.credentials.password);
    await this.users.create({ username: this.credentials.username, passwordHash });
    return { created: true };
  }
}
