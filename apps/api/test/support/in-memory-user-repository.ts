import type { NewUser, User, UserRepository } from '../../src/application/user-repository.js';

/** Fake do repositório de usuários: guarda em memória, com ids sequenciais (`user-1`, ...). */
export class InMemoryUserRepository implements UserRepository {
  readonly stored: User[] = [];

  findByUsername(username: string): Promise<User | undefined> {
    return Promise.resolve(this.stored.find((user) => user.username === username));
  }

  create(newUser: NewUser): Promise<User> {
    const user: User = { ...newUser, id: `user-${this.stored.length + 1}` };
    this.stored.push(user);
    return Promise.resolve(user);
  }
}
