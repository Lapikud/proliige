import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { env } from "~/env.config";
import * as schema from "./schema";

export * as schema from "./schema";

declare global {
  var databaseConnection: ReturnType<typeof postgres> | undefined;
}

export function getDatabase() {
  globalThis.databaseConnection ??= postgres(env.DATABASE_URL, { max: 10 });

  return drizzle(globalThis.databaseConnection, { schema });
}

export type Database = ReturnType<typeof getDatabase>;
