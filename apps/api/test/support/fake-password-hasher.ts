import type { PasswordHasher } from '../../src/application/password-hasher.js';

/**
 * Fake do hash: um prefixo reversível, rápido e determinístico (não protege nada, só para testes).
 * Registra as senhas conferidas em `verifiedPasswords` para os testes checarem que a conferência ocorreu.
 */
export class FakePasswordHasher implements PasswordHasher {
  readonly verifiedPasswords: string[] = [];

  hash(plainPassword: string): Promise<string> {
    return Promise.resolve(`hashed:${plainPassword}`);
  }

  verify(plainPassword: string, passwordHash: string): Promise<boolean> {
    this.verifiedPasswords.push(plainPassword);
    return Promise.resolve(passwordHash === `hashed:${plainPassword}`);
  }
}
