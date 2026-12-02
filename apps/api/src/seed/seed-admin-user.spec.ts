import { describe, expect, it } from 'vitest';
import { FakePasswordHasher } from '../../test/support/fake-password-hasher.js';
import { InMemoryUserRepository } from '../../test/support/in-memory-user-repository.js';
import { SeedAdminUser } from './seed-admin-user.js';

const credentials = { username: 'admin', password: 'senha-do-admin-1' };

function buildSeed(): { seed: SeedAdminUser; users: InMemoryUserRepository } {
  const users = new InMemoryUserRepository();
  return { seed: new SeedAdminUser(users, new FakePasswordHasher(), credentials), users };
}

describe('SeedAdminUser', () => {
  it('cria o administrador guardando o hash da senha, nunca a senha', async () => {
    const { seed, users } = buildSeed();

    const result = await seed.execute();

    expect(result).toEqual({ created: true });
    expect(users.stored).toHaveLength(1);
    expect(users.stored[0]).toMatchObject({
      username: 'admin',
      passwordHash: 'hashed:senha-do-admin-1',
    });
  });

  it('é idempotente: se o administrador já existe, não cria outro nem troca a senha', async () => {
    const { seed, users } = buildSeed();
    await seed.execute();
    const original = users.stored[0];

    const secondRun = await seed.execute();

    expect(secondRun).toEqual({ created: false });
    expect(users.stored).toEqual([original]);
  });
});
