import bcrypt from 'bcryptjs';
import type { PasswordHasher } from '../../application/password-hasher.js';

/** Custo do bcrypt em produção: ~250 ms por hash num servidor comum, o que encarece força bruta. */
export const DEFAULT_BCRYPT_COST = 12;

/**
 * Hash de senha com bcrypt (implementação em JavaScript puro, que dispensa compilar módulo nativo
 * na imagem Docker). A comparação do bcrypt não depende de onde as senhas diferem.
 */
export class BcryptPasswordHasher implements PasswordHasher {
  constructor(private readonly cost: number = DEFAULT_BCRYPT_COST) {}

  hash(plainPassword: string): Promise<string> {
    return bcrypt.hash(plainPassword, this.cost);
  }

  verify(plainPassword: string, passwordHash: string): Promise<boolean> {
    return bcrypt.compare(plainPassword, passwordHash);
  }
}
