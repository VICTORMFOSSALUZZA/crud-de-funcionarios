import { describe, expect, it } from 'vitest';
import { FakePasswordHasher } from '../../test/support/fake-password-hasher.js';
import { FakeTokenService } from '../../test/support/fake-token-service.js';
import { InMemoryUserRepository } from '../../test/support/in-memory-user-repository.js';
import { InvalidCredentialsError, LoginUser } from './login-user.js';

async function buildLogin(): Promise<{ login: LoginUser; users: InMemoryUserRepository }> {
  const users = new InMemoryUserRepository();
  const hasher = new FakePasswordHasher();
  await users.create({ username: 'admin', passwordHash: await hasher.hash('senha-correta') });
  return { login: new LoginUser(users, hasher, new FakeTokenService()), users };
}

describe('LoginUser', () => {
  it('devolve o token do usuário quando usuário e senha conferem', async () => {
    const { login } = await buildLogin();

    const result = await login.execute({ username: 'admin', password: 'senha-correta' });

    expect(result).toEqual({ token: 'token:user-1:admin' });
  });

  it('recusa a senha errada', async () => {
    const { login } = await buildLogin();

    await expect(login.execute({ username: 'admin', password: 'outra' })).rejects.toBeInstanceOf(
      InvalidCredentialsError,
    );
  });

  it('recusa o usuário inexistente', async () => {
    const { login } = await buildLogin();

    await expect(
      login.execute({ username: 'ninguem', password: 'senha-correta' }),
    ).rejects.toBeInstanceOf(InvalidCredentialsError);
  });

  it('responde igual para usuário inexistente e senha errada', async () => {
    const { login } = await buildLogin();

    const wrongUser = await login.execute({ username: 'ninguem', password: 'x' }).catch(String);
    const wrongPassword = await login.execute({ username: 'admin', password: 'x' }).catch(String);

    expect(wrongUser).toBe(wrongPassword);
    expect(wrongUser).not.toMatch(/ninguem|admin/);
  });

  it('confere a senha mesmo sem o usuário existir', async () => {
    const hasher = new FakePasswordHasher();
    const login = new LoginUser(new InMemoryUserRepository(), hasher, new FakeTokenService());

    await login.execute({ username: 'ninguem', password: 'tentativa' }).catch(() => undefined);

    expect(hasher.verifiedPasswords).toEqual(['tentativa']);
  });
});
