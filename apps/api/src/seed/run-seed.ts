import type { Connection } from 'mongoose';
import { BcryptPasswordHasher } from '../infrastructure/auth/bcrypt-password-hasher.js';
import {
  ConfigError,
  loadAdminCredentials,
  loadConfig,
} from '../infrastructure/config/load-config.js';
import { MongooseEmployeeRepository } from '../infrastructure/persistence/mongoose-employee-repository.js';
import { MongooseUserRepository } from '../infrastructure/persistence/mongoose-user-repository.js';
import { openDatabaseConnection } from '../infrastructure/persistence/open-database-connection.js';
import { RegisterEmployee } from '../application/register-employee.js';
import { SAMPLE_EMPLOYEES } from './sample-employees.js';
import { SeedAdminUser } from './seed-admin-user.js';
import { SeedEmployees } from './seed-employees.js';

async function seedAdmin(connection: Connection): Promise<void> {
  const users = new MongooseUserRepository(connection);
  await users.ensureIndexes();
  const seed = new SeedAdminUser(users, new BcryptPasswordHasher(), loadAdminCredentials());
  const { created } = await seed.execute();
  console.log(created ? 'Administrador criado.' : 'Administrador já existia.');
}

async function seedEmployees(connection: Connection): Promise<void> {
  const employees = new MongooseEmployeeRepository(connection);
  await employees.ensureIndexes();
  const seed = new SeedEmployees(new RegisterEmployee(employees), employees, SAMPLE_EMPLOYEES);
  const { created, skipped } = await seed.execute();
  console.log(`Funcionários: ${created} criado(s), ${skipped} já existia(m).`);
}

/** Ponto de entrada de `npm run seed`: saída de texto simples, pensada para quem lê o terminal. */
async function runSeed(): Promise<void> {
  const connection = await openDatabaseConnection(loadConfig().mongodbUri);
  try {
    await seedAdmin(connection);
    await seedEmployees(connection);
  } finally {
    await connection.close();
  }
}

runSeed().catch((error: unknown) => {
  const message = error instanceof ConfigError ? error.message : String(error);
  console.error(`Falha ao popular a base: ${message}`);
  process.exit(1);
});
