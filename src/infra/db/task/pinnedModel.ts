import { gte } from "drizzle-orm";
import { check, index, integer, pgTable, primaryKey, uuid } from "drizzle-orm/pg-core";
import { predicate } from "../predicate";
import { users } from "../user/model";
import { tasks } from "./model";

export const pinnedTasks = pgTable(
  "pinned_tasks",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    taskId: uuid("task_id")
      .notNull()
      .references(() => tasks.id, { onDelete: "cascade" }),
    times: integer("times").notNull().default(1),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.taskId] }),
    index("pinned_tasks_task_idx").on(t.taskId),
    check("pinned_tasks_times_check", predicate(gte(t.times, 1))),
  ],
);
