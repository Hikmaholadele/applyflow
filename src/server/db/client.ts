import "server-only";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { drizzle as drizzlePostgres } from "drizzle-orm/postgres-js";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import postgres from "postgres";
import * as schema from "./schema";

/**
 * Database access.
 *
 * - With DATABASE_URL set (production, preview, or a local Postgres), ApplyFlow
 *   connects with postgres.js. Migrations are applied ahead of time with
 *   `npm run db:migrate`.
 * - Without it, in development only, ApplyFlow runs an embedded Postgres (PGlite)
 *   stored in `.data/pglite` and applies migrations automatically, so the app
 *   works with zero setup.
 */

export type Database = PgDatabase<PgQueryResultHKT, typeof schema>;

export type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0];

const globalForDb = globalThis as unknown as { applyflowDb?: Promise<Database> };

async function createEmbedded(dataDir: string | undefined): Promise<Database> {
  const { PGlite } = await import("@electric-sql/pglite");
  const { drizzle } = await import("drizzle-orm/pglite");
  const { migrate } = await import("drizzle-orm/pglite/migrator");
  if (dataDir) await mkdir(dataDir, { recursive: true });
  const client = new PGlite(dataDir);
  const db = drizzle(client, { schema });
  await migrate(db, { migrationsFolder: path.join(process.cwd(), "drizzle") });
  return db as unknown as Database;
}

function createPostgres(url: string): Database {
  // `prepare: false` keeps us compatible with transaction-mode poolers
  // (Neon, Supabase, PgBouncer) that serverless platforms usually need.
  const client = postgres(url, { prepare: false, max: 5 });
  return drizzlePostgres(client, { schema }) as unknown as Database;
}

export function getDb(): Promise<Database> {
  if (!globalForDb.applyflowDb) {
    const url = process.env.DATABASE_URL;
    if (url) {
      globalForDb.applyflowDb = Promise.resolve(createPostgres(url));
    } else if (process.env.NODE_ENV === "production") {
      throw new Error("DATABASE_URL is not set. See .env.example and docs/deployment.md.");
    } else {
      const dir = process.env.NODE_ENV === "test" ? undefined : path.join(process.cwd(), ".data", "pglite");
      globalForDb.applyflowDb = createEmbedded(dir).catch((err) => {
        globalForDb.applyflowDb = undefined; // allow a retry on the next request
        throw err;
      });
    }
  }
  return globalForDb.applyflowDb;
}

/** Test helper: start every test file with a fresh in-memory database. */
export function resetDbForTests(): void {
  globalForDb.applyflowDb = undefined;
}
