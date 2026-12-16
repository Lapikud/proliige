import { and, eq, inArray, isNull } from "drizzle-orm";
import type { TaskRepository } from "~/core/ports/task";
import { notFound, taskNotFound, taskRemoved } from "~/domain/errors";
import { proofs } from "../proof/model";
import { pointsLedger } from "../points/model";
import type { Database } from "../client";
import { createTaskBulk } from "./bulk";
import { tasks } from "./model";
import { pinnedTasks } from "./pinnedModel";
import { toTask } from "./map";
import { createTaskRead } from "./read";
import { onlyRow } from "../rows";
import { reverseCredits } from "../points/reversal";
import { lockTask } from "./lock";

export function createTaskRepository(db: Database): TaskRepository {
  return {
    ...createTaskRead(db),
    ...createTaskBulk(db),
    async create(input) {
      const row = onlyRow(await db.insert(tasks).values(input).returning());

      return toTask(row);
    },

    async setPinnedTimes({ taskId, userId, times }) {
      if (times === 0) {
        await db
          .delete(pinnedTasks)
          .where(and(eq(pinnedTasks.taskId, taskId), eq(pinnedTasks.userId, userId)));

        return;
      }

      await db
        .insert(pinnedTasks)
        .values({
          taskId,
          userId,
          times,
        })
        .onConflictDoUpdate({
          target: [pinnedTasks.userId, pinnedTasks.taskId],
          set: { times },
        });
    },

    async update(id, input) {
      return db.transaction(async (tx) => {
        const existing = await lockTask(tx, id);

        if (existing.removedAt !== null) {
          throw taskRemoved();
        }

        const row = onlyRow(
          await tx
            .update(tasks)
            .set({
              ...input,
              updatedAt: new Date(),
            })
            .where(eq(tasks.id, id))
            .returning(),
        );

        if (existing.points !== input.points) {
          await tx
            .update(pointsLedger)
            .set({ points: input.points })
            .where(
              and(
                isNull(pointsLedger.reversalOf),
                inArray(
                  pointsLedger.proofId,
                  tx
                    .select({ id: proofs.id })
                    .from(proofs)
                    .where(and(eq(proofs.taskId, id), eq(proofs.status, "approved"))),
                ),
              ),
            );
        }

        return toTask(row);
      });
    },

    async removeWithHistory({ taskId, removedBy, now }) {
      await db.transaction(async (tx) => {
        const task = await lockTask(tx, taskId);

        if (task.removedAt !== null) {
          return;
        }

        await tx
          .update(proofs)
          .set({
            status: "rejected",
            rejectionReason: "Task removed",
            reviewedBy: removedBy,
            reviewedAt: now,
          })
          .where(and(eq(proofs.taskId, taskId), eq(proofs.status, "pending")));

        await reverseCredits(
          tx,
          inArray(
            pointsLedger.proofId,
            tx.select({ id: proofs.id }).from(proofs).where(eq(proofs.taskId, taskId)),
          ),
          now,
        );

        await tx
          .update(tasks)
          .set({
            removedBy,
            removedAt: now,
            updatedAt: now,
          })
          .where(eq(tasks.id, taskId));
      });
    },

    async remove(id) {
      await db.delete(tasks).where(eq(tasks.id, id));
    },

    async publishSuggestion(id) {
      const rows = await db
        .update(tasks)
        .set({
          suggestionPending: false,
          updatedAt: new Date(),
        })
        .where(isSuggestion(id))
        .returning({ id: tasks.id });

      checkSuggestionFound(rows);
    },

    async declineSuggestion(id) {
      const rows = await db.delete(tasks).where(isSuggestion(id)).returning({ id: tasks.id });

      checkSuggestionFound(rows);
    },

    async setArchived(id, archived) {
      const [row] = await db
        .update(tasks)
        .set({
          archivedAt: archived ? new Date() : null,
          updatedAt: new Date(),
        })
        .where(and(eq(tasks.id, id), isNull(tasks.removedAt)))
        .returning();

      if (row === undefined) {
        const existing = await db
          .select({ id: tasks.id })
          .from(tasks)
          .where(eq(tasks.id, id))
          .limit(1);

        if (existing.length === 0) {
          throw taskNotFound();
        }

        throw taskRemoved();
      }

      return toTask(row);
    },
  };
}

const isSuggestion = (id: string) => and(eq(tasks.id, id), eq(tasks.suggestionPending, true));

function checkSuggestionFound(changed: ReadonlyArray<unknown>): void {
  if (changed.length === 0) {
    throw notFound("That suggestion does not exist.");
  }
}
