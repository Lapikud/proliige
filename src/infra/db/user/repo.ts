import { and, asc, desc, eq, gt, isNull, max, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import type { UserLookupOptions, UserRepository } from "~/core/ports/user";
import { hasRole, toProfileView, type User } from "~/domain/user";
import type { Database } from "../client";
import { pointsLedger } from "../points/model";
import { proofs } from "../proof/model";
import { recognitions } from "../recognition/model";
import { tasks } from "../task/model";
import { findUser } from "./find";
import { toUser } from "./map";
import { users } from "./model";
import { onlyRow } from "../rows";

export function createUserRepository(db: Database): UserRepository {
  return {
    async upsertFromIdentity(input) {
      const row = onlyRow(
        await db
          .insert(users)
          .values({
            ipaUniqueId: input.ipaUniqueId,
            uid: input.uid,
            displayName: input.displayName,
            freeipaGroups: [...input.groups],
            lastSeenAt: new Date(),
          })

          .onConflictDoUpdate({
            target: users.ipaUniqueId,
            set: {
              uid: input.uid,
              displayName: input.displayName,
              freeipaGroups: [...input.groups],
              lastSeenAt: new Date(),
              updatedAt: new Date(),
            },
          })
          .returning(),
      );

      return toUser(row);
    },

    findById(id: string, options: UserLookupOptions = {}): Promise<User | null> {
      return findUser(db, eq(users.id, id), options);
    },

    findByUid(uid: string, options: UserLookupOptions = {}): Promise<User | null> {
      return findUser(db, eq(users.uid, uid), options);
    },

    async listPixels() {
      const totalPoints = sql`coalesce(sum(${pointsLedger.points}), 0)`.mapWith(Number);

      const countProofs = (status: "approved" | "pending") =>
        db.$count(proofs, and(eq(proofs.userId, users.id), eq(proofs.status, status)));

      const reversal = alias(pointsLedger, "reversal");

      const latestAwards = await db
        .selectDistinctOn([pointsLedger.userId], {
          userId: pointsLedger.userId,
          taskTitle: tasks.title,
          contribution: recognitions.description,
        })
        .from(pointsLedger)
        .leftJoin(reversal, eq(reversal.reversalOf, pointsLedger.id))
        .leftJoin(proofs, eq(proofs.id, pointsLedger.proofId))
        .leftJoin(tasks, eq(tasks.id, proofs.taskId))
        .leftJoin(recognitions, eq(recognitions.id, pointsLedger.recognitionId))
        .where(
          and(isNull(pointsLedger.reversalOf), isNull(reversal.id), gt(pointsLedger.points, 0)),
        )
        .orderBy(pointsLedger.userId, desc(pointsLedger.awardedAt), desc(pointsLedger.id));

      const lastAwards = new Map(
        latestAwards.map(({ userId, taskTitle, contribution }) => [
          userId,
          taskTitle ?? contribution?.split("\n")[0] ?? null,
        ]),
      );

      const rows = await db
        .select({
          totalPoints,
          user: users,
          lastUpdatedAt: max(pointsLedger.createdAt),
          approvedProofs: countProofs("approved"),
          pendingProofs: countProofs("pending"),
        })
        .from(users)
        .leftJoin(pointsLedger, eq(pointsLedger.userId, users.id))
        .groupBy(users.id)
        .orderBy(desc(totalPoints), asc(users.displayName));

      return rows.flatMap(({ user: row, ...standing }) => {
        const user = toUser(row);

        return hasRole(user, "pixel")
          ? [
              {
                ...toProfileView(user),
                ...standing,
                lastAward: lastAwards.get(row.id) ?? null,
              },
            ]
          : [];
      });
    },

    async setExcluded({ userId, excluded }) {
      const [row] = await db
        .update(users)
        .set({
          excluded,
          updatedAt: new Date(),
        })
        .where(eq(users.id, userId))
        .returning();

      return row === undefined ? null : toUser(row);
    },
  };
}
