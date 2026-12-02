import type { Connection, Model } from 'mongoose';
import type { NewUser, User, UserRepository } from '../../application/user-repository.js';
import { userSchema, type StoredUser, type UserDocument } from './user-document.js';

function toUser(stored: StoredUser): User {
  return {
    id: stored._id.toHexString(),
    username: stored.username,
    passwordHash: stored.passwordHash,
  };
}

/** Repositório de usuários sobre MongoDB; junto com o de funcionários, o único que conhece Mongoose. */
export class MongooseUserRepository implements UserRepository {
  private readonly model: Model<UserDocument>;

  constructor(connection: Connection) {
    this.model = connection.model<UserDocument>('User', userSchema, 'users');
  }

  /** Espera o índice único ser criado; o composition root e o seed chamam na subida. */
  async ensureIndexes(): Promise<void> {
    await this.model.init();
  }

  async findByUsername(username: string): Promise<User | undefined> {
    // `$eq` impede que um objeto vindo do corpo da requisição seja lido como operador.
    const stored = await this.model.findOne({ username: { $eq: username } }).lean<StoredUser>();
    return stored ? toUser(stored) : undefined;
  }

  async create(newUser: NewUser): Promise<User> {
    const document = await this.model.create(newUser);
    return toUser(document.toObject());
  }
}
