import { drizzle, type PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema';

const globalForDb = globalThis as typeof globalThis & {
  pgClient?: postgres.Sql;
};

function createPostgresClient(): postgres.Sql {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('DATABASE_URL environment variable is not set.');
  }

  return postgres(connectionString, {
    prepare: false,
  });
}

const client = globalForDb.pgClient ?? createPostgresClient();

if (process.env.NODE_ENV !== 'production') {
  globalForDb.pgClient = client;
}

export const db: PostgresJsDatabase<typeof schema> = drizzle(client, {
  schema,
});

export type Database = typeof db;
