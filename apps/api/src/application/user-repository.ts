/** Usuário que pode entrar no sistema; a senha nunca é guardada, só o hash. */
export interface User {
  id: string;
  username: string;
  passwordHash: string;
}

export interface NewUser {
  username: string;
  passwordHash: string;
}

/** Porta de persistência dos usuários; só o Mongoose a implementa de verdade. */
export interface UserRepository {
  findByUsername(username: string): Promise<User | undefined>;
  create(newUser: NewUser): Promise<User>;
}
