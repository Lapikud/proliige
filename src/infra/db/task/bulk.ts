import { and, eq, inArray, isNotNull, isNull } from "drizzle-orm";
import type { TaskRepository } from "~/core/ports/task";
import { conflict, categoryNotFound } from "~/domain/errors";
import { categories } from "../category/model";
import type { Database } from "../client";
import { isForeignKeyViolation } from "../errors";
import { tasks } from "./model";
import { lockPresentTasks } from "./lock";

type TaskBulk = Pick<TaskRepository, "moveMany" | "undoMoveMany" | "setArchivedMany">;

export function createTaskBulk(db: Database): TaskBulk {
  return {
    async moveMany(ids, categoryId) {
      return db.transaction(async (tx) => {
        const [category] = await tx
          .select({ id: categories.id })
          .from(categories)
          .where(eq(categories.id, categoryId))
          .limit(1);

        if (category === undefined) {
          throw categoryNotFound();
        }

        const existing = await lockPresentTasks(tx, ids);

        const existingById = new Map(existing.map((task) => [task.id, task]));

        const moves = ids.flatMap((id) => {
          const task = existingById.get(id);

          if (task === undefined || task.categoryId === categoryId) {
            return [];
          }

          return [
            {
              taskId: task.id,
              fromCategoryId: task.categoryId,
              toCategoryId: categoryId,
            },
          ];
        });

        if (moves.length > 0) {
          await tx
            .update(tasks)
            .set({
              categoryId,
              updatedAt: new Date(),
            })
            .where(
              inArray(
                tasks.id,
                moves.map(({ taskId }) => taskId),
              ),
            );
        }

        return moves;
      });
    },

    async undoMoveMany(moves) {
      await db.transaction(async (tx) => {
        const ids = moves.map(({ taskId }) => taskId);

        const existing = await lockPresentTasks(
          tx,
          ids,
          "One or more moved tasks no longer exist; no changes were made.",
        );

        const currentCategories = new Map(existing.map(({ id, categoryId }) => [id, categoryId]));

        if (
          moves.some(({ taskId, toCategoryId }) => currentCategories.get(taskId) !== toCategoryId)
        ) {
          throw conflict(
            "Some tasks have changed categories since the move; no changes were made.",
          );
        }

        const fromCategoryIds = new Set(moves.map(({ fromCategoryId }) => fromCategoryId));

        try {
          await Promise.all(
            [...fromCategoryIds].map((fromCategoryId) =>
              tx
                .update(tasks)
                .set({
                  categoryId: fromCategoryId,
                  updatedAt: new Date(),
                })
                .where(
                  inArray(
                    tasks.id,
                    moves
                      .filter((move) => move.fromCategoryId === fromCategoryId)
                      .map(({ taskId }) => taskId),
                  ),
                ),
            ),
          );
        } catch (error) {
          if (isForeignKeyViolation(error)) {
            throw conflict("The original category no longer exists; no changes were made.");
          }

          throw error;
        }
      });
    },

    async setArchivedMany(ids, archived) {
      return db.transaction(async (tx) => {
        await lockPresentTasks(tx, ids);

        const rows = await tx
          .update(tasks)
          .set({
            archivedAt: archived ? new Date() : null,
            updatedAt: new Date(),
          })
          .where(
            and(
              inArray(tasks.id, ids),
              archived ? isNull(tasks.archivedAt) : isNotNull(tasks.archivedAt),
            ),
          )
          .returning({ id: tasks.id });

        return rows.map(({ id }) => id);
      });
    },
  };
}
