import { eq, inArray } from "drizzle-orm";
import { taskNotFound, taskRemoved, notFound } from "~/domain/errors";
import type { Database } from "../client";
import { tasks } from "./model";

type Reader = Pick<Database, "select">;

export async function lockTask(tx: Reader, taskId: string) {
  const [task] = await tx.select().from(tasks).where(eq(tasks.id, taskId)).limit(1).for("update");

  if (task === undefined) {
    throw taskNotFound();
  }

  return task;
}

export async function lockPresentTasks(
  tx: Reader,
  taskIds: ReadonlyArray<string>,
  missing = "One or more selected tasks do not exist.",
) {
  const locked = await tx
    .select()
    .from(tasks)
    .where(inArray(tasks.id, [...taskIds]))
    .orderBy(tasks.id)
    .for("update");

  if (locked.length !== taskIds.length) {
    throw notFound(missing);
  }

  if (locked.some(({ removedAt }) => removedAt !== null)) {
    throw taskRemoved();
  }

  return locked;
}
