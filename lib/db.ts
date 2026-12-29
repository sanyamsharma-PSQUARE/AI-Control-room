import { drizzle as pgDrizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

export type Db = PostgresJsDatabase<typeof schema>;
const store = globalThis as unknown as { roomDb?: Promise<Db> };

async function open(): Promise<Db> {
  const url = process.env.DATABASE_URL;
  // prepare: false lets this work behind a connection pooler such as Neon or Supabase
  if (url) return pgDrizzle(postgres(url, { prepare: false, max: 5 }), { schema });
  if (process.env.VERCEL) throw new Error("DATABASE_URL is missing");
  // Your computer and the tests: a small Postgres that needs no setup
  const { PGlite } = await import("@electric-sql/pglite");
  const { drizzle } = await import("drizzle-orm/pglite");
  const { migrate } = await import("drizzle-orm/pglite/migrator");
  const local = drizzle(new PGlite(process.env.PGLITE_DIR ?? ".data"), { schema });
  await migrate(local, { migrationsFolder: "drizzle" });
  return local as unknown as Db;
}

export const getDb = () =>
  (store.roomDb ??= open().catch((e) => {
    store.roomDb = undefined;
    throw e;
  }));

export const newId = () => crypto.randomUUID().slice(0, 13);
