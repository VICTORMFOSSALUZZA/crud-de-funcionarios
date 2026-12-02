import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose, { type Connection } from 'mongoose';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { MongooseUserRepository } from './mongoose-user-repository.js';

const newUser = { username: 'admin', passwordHash: '$2b$04$hash-de-exemplo' };

describe('MongooseUserRepository (MongoDB em memória)', () => {
  let server: MongoMemoryServer;
  let connection: Connection;
  let repository: MongooseUserRepository;

  beforeAll(async () => {
    server = await MongoMemoryServer.create();
    connection = await mongoose.createConnection(server.getUri('crud_test')).asPromise();
    repository = new MongooseUserRepository(connection);
    await repository.ensureIndexes();
  }, 120_000);

  afterAll(async () => {
    await connection.close();
    await server.stop();
  });

  beforeEach(async () => {
    await connection.collection('users').deleteMany({});
  });

  it('grava o usuário e devolve com id', async () => {
    const created = await repository.create(newUser);

    expect(created.id).toMatch(/^[0-9a-f]{24}$/);
    expect(created).toEqual({ ...newUser, id: created.id });
  });

  it('encontra o usuário pelo nome de usuário', async () => {
    const created = await repository.create(newUser);

    expect(await repository.findByUsername('admin')).toEqual(created);
  });

  it('devolve undefined quando o usuário não existe', async () => {
    expect(await repository.findByUsername('ninguem')).toBeUndefined();
  });

  it('não deixa dois usuários com o mesmo nome (índice único)', async () => {
    await repository.create(newUser);

    await expect(repository.create(newUser)).rejects.toThrow(/duplicate key/);
  });

  it('recusa um operador do MongoDB no lugar do nome em vez de usá-lo como filtro', async () => {
    await repository.create(newUser);

    const injected = { $ne: '' } as unknown as string;
    await expect(repository.findByUsername(injected)).rejects.toThrow(/Cast to string/);
  });
});
