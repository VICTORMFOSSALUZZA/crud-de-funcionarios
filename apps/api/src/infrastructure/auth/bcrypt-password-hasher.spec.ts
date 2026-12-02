import { describe, expect, it } from 'vitest';
import { BcryptPasswordHasher } from './bcrypt-password-hasher.js';

// Custo mínimo do bcrypt: o teste verifica o contrato, não a lentidão do algoritmo.
const hasher = new BcryptPasswordHasher(4);

describe('BcryptPasswordHasher', () => {
  it('gera um hash bcrypt que não contém a senha', async () => {
    const hash = await hasher.hash('senha-secreta');

    expect(hash).toMatch(/^\$2[aby]\$04\$/);
    expect(hash).not.toContain('senha-secreta');
  });

  it('gera hashes diferentes para a mesma senha (salt aleatório)', async () => {
    expect(await hasher.hash('mesma')).not.toBe(await hasher.hash('mesma'));
  });

  it('confere a senha certa e recusa a errada', async () => {
    const hash = await hasher.hash('senha-secreta');

    expect(await hasher.verify('senha-secreta', hash)).toBe(true);
    expect(await hasher.verify('senha-errada', hash)).toBe(false);
  });

  it('recusa em vez de lançar quando o hash guardado é inválido', async () => {
    expect(await hasher.verify('qualquer', 'não-é-um-hash')).toBe(false);
  });
});
