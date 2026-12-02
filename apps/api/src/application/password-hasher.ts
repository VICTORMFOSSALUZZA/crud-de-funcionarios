/** Porta do hash de senhas, para a regra de negócio não conhecer a biblioteca de hash. */
export interface PasswordHasher {
  hash(plainPassword: string): Promise<string>;
  /** Deve levar o mesmo tempo para senha certa e errada (comparação em tempo constante). */
  verify(plainPassword: string, passwordHash: string): Promise<boolean>;
}
