import { z } from "zod";
import type { TaskInput } from "~/core/services/task";
import { maxPinnedTimes, taskPolicies } from "~/domain/task";
import { hasDuplicates } from "~/domain/duplicates";
import { textUpTo } from "~/actions/text";

export const pointsSchema = z
  .number("Enter a number.")
  .int("Points must be a whole number.")
  .min(0, "Points cannot be negative.")
  .max(100_000, "Points can be at most 100000.");

export const taskSchema = z.object({
  title: textUpTo(120, "the title").min(1, "A task needs a title."),
  description: textUpTo(2000, "the description"),
  categoryId: z.uuid("Pick a category."),
  points: pointsSchema,
  policy: z.enum(taskPolicies, "Pick how often the task can be done."),
  cooldownSeconds: z
    .number("Enter a duration like 2m or 1d 4h.")
    .int("Enter a duration like 2m or 1d 4h.")
    .min(0, "Cooldown cannot be negative.")
    .max(2_147_483_647, "Cooldown is too long."),
  photoRequired: z.boolean(),
  photoInstructions: textUpTo(200, "photo instructions"),
  textRequired: z.boolean(),
  showOnFeed: z.boolean(),
}) satisfies z.ZodType<TaskInput>;

export const createTaskSchema = z.object({ task: taskSchema });

export const updateTaskSchema = z.object({
  taskId: z.uuid(),
  task: taskSchema,
});

export const archiveTaskSchema = z.object({
  taskId: z.uuid(),
  archived: z.boolean(),
});

export const removeTaskSchema = z.object({ taskId: z.uuid() });

export const setPinnedTimesSchema = z.object({
  taskId: z.uuid(),
  times: z.number().int().min(0).max(maxPinnedTimes),
});

export const suggestionSchema = z.object({ taskId: z.uuid() });

const taskIdsSchema = z
  .array(z.uuid())
  .min(1, "Select one or more tasks.")
  .refine((ids) => !hasDuplicates(ids), "Select each task only once.");

export const moveTasksSchema = z.object({
  taskIds: taskIdsSchema,
  categoryId: z.uuid(),
});

export const setTasksArchivedSchema = z.object({
  taskIds: taskIdsSchema,
  archived: z.boolean(),
});

export const undoMoveTasksSchema = z.object({
  moves: z
    .array(
      z.object({
        taskId: z.uuid(),
        fromCategoryId: z.uuid(),
        toCategoryId: z.uuid(),
      }),
    )
    .min(1)
    .refine((moves) => !hasDuplicates(moves.map(({ taskId }) => taskId))),
});

export type TaskValues = z.infer<typeof taskSchema>;
