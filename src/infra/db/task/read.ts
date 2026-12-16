import { and, asc, eq, inArray, isNotNull, isNull, type SQL } from "drizzle-orm";
import type { TaskListItem, TaskRepository } from "~/core/ports/task";
import {
  completionPolicy,
  type UserStanding,
  type ProofSnapshot,
  standingOf,
} from "~/domain/completionPolicy";
import { cooldownExpiresAt, type ProofStatus } from "~/domain/proof";
import type { Task } from "~/domain/task";
import { categories } from "../category/model";
import { proofs } from "../proof/model";
import type { Database } from "../client";
import { users } from "../user/model";
import { tasks } from "./model";
import { pinnedTasks } from "./pinnedModel";
import { toTask } from "./map";
import { listSnapshots, snapshotColumns } from "../proof/snapshots";

export function createTaskRead(
  db: Database,
): Pick<TaskRepository, "listActive" | "listAll" | "findById" | "findOwn" | "findDetail"> {
  return {
    async listActive(userId) {
      const rows = await openTasks(db, userId, isNull(tasks.archivedAt)).orderBy(
        asc(categories.name),
        asc(tasks.title),
      );

      if (rows.length === 0) {
        return [];
      }

      const taskIds = rows.map(({ task }) => task.id);

      const proofRows = await db
        .select({
          taskId: proofs.taskId,
          ...snapshotColumns,
        })
        .from(proofs)
        .where(inArray(proofs.taskId, taskIds));

      const proofsByTask = Map.groupBy(proofRows, ({ taskId }) => taskId);

      return rows.map((row) =>
        toListItem(
          toTask(row.task),
          row.categoryName,
          userId,
          proofsByTask.get(row.task.id) ?? [],
          row.pinnedTimes ?? 0,
        ),
      );
    },

    async listAll() {
      const rows = await db
        .select({
          task: tasks,
          categoryName: categories.name,
          suggestedByName: users.displayName,
        })
        .from(tasks)
        .innerJoin(categories, eq(categories.id, tasks.categoryId))
        .leftJoin(users, eq(users.id, tasks.suggestedBy))
        .where(isNull(tasks.createdBy))
        .orderBy(asc(categories.name), asc(tasks.title));

      return rows.map((row) => ({
        task: toTask(row.task),
        categoryName: row.categoryName,
        suggestedByName: row.suggestedByName,
      }));
    },

    async findById(id) {
      const [row] = await db.select().from(tasks).where(eq(tasks.id, id)).limit(1);

      return row === undefined ? null : toTask(row);
    },

    async findOwn(id) {
      const [row] = await db
        .select()
        .from(tasks)
        .where(and(eq(tasks.id, id), isNotNull(tasks.createdBy)))
        .limit(1);

      return row === undefined ? null : toTask(row);
    },

    async findDetail(id, userId) {
      const [row] = await openTasks(db, userId, eq(tasks.id, id)).limit(1);

      if (row === undefined) {
        return null;
      }

      return toListItem(
        toTask(row.task),
        row.categoryName,
        userId,
        await listSnapshots(db, id),
        row.pinnedTimes ?? 0,
      );
    },
  };
}

function toListItem(
  task: Task,
  categoryName: string,
  userId: string,
  rows: ReadonlyArray<ProofSnapshot>,
  pinnedTimes: number,
): TaskListItem {
  const policy = completionPolicy(task.policy);
  const others = rows.filter((row) => row.userId !== userId);
  const standing = standingOf(rows, userId);

  return {
    task,
    categoryName,
    pinnedTimes,
    userProofStatus: userStatus(standing),
    userCooldownUntil: policy.usesCooldown
      ? cooldownExpiresAt(standing.lastApprovedAt, task.cooldownSeconds)
      : null,
    takenByAnother: policy.exclusive && others.some((row) => row.status !== "rejected"),
  };
}

function userStatus({ pendingByUser, completedByUser }: UserStanding): ProofStatus | null {
  if (pendingByUser) {
    return "pending";
  }

  if (completedByUser) {
    return "approved";
  }

  return null;
}

const openTasks = (db: Database, userId: string, condition: SQL) =>
  db
    .select({
      task: tasks,
      categoryName: categories.name,
      pinnedTimes: pinnedTasks.times,
    })
    .from(tasks)
    .innerJoin(categories, eq(categories.id, tasks.categoryId))
    .leftJoin(pinnedTasks, and(eq(pinnedTasks.taskId, tasks.id), eq(pinnedTasks.userId, userId)))
    .where(
      and(
        condition,
        isNull(tasks.removedAt),
        isNull(tasks.createdBy),
        eq(tasks.suggestionPending, false),
      ),
    );
