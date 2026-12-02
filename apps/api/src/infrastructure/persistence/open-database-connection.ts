import mongoose, { type Connection } from 'mongoose';

/**
 * Abre a conexão com o MongoDB e só devolve quando ela está pronta, para a API não subir
 * aceitando requisições sem banco.
 */
export async function openDatabaseConnection(uri: string): Promise<Connection> {
  return mongoose.createConnection(uri, { serverSelectionTimeoutMS: 5000 }).asPromise();
}
