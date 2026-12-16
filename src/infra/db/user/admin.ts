import { arrayOverlaps, asc } from "drizzle-orm";
import type { AdminDirectoryPort } from "~/core/ports/notification";
import type { Database } from "../client";
import { users, publicUserColumns } from "./model";

export function createAdminDirectory(
  db: Database,
  adminGroups: ReadonlyArray<string>,
): AdminDirectoryPort {
  return {
    async listAdmins() {
      if (adminGroups.length === 0) {
        return [];
      }

      return db
        .select(publicUserColumns)
        .from(users)
        .where(arrayOverlaps(users.freeipaGroups, [...adminGroups]))
        .orderBy(asc(users.displayName));
    },
  };
}
