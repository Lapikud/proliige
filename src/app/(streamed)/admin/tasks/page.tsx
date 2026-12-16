import type { Metadata } from "next";
import type { FC } from "react";
import { z } from "zod";
import type { TaskView } from "~/components/admin/task/model";
import { TaskManager } from "./_components/manager";
import type { Task } from "~/domain/task";
import { taskService, categoryService } from "~/infra";
import { userCanManageTasks } from "~/domain/rules";
import { requireUser } from "~/lib/user";

export const metadata: Metadata = { title: "Tasks" };

const toTaskView = ({
  task,
  categoryName,
  suggestedByName,
}: {
  task: Task;
  categoryName: string;
  suggestedByName: string | null;
}): TaskView => ({
  categoryName,
  id: task.id,
  title: task.title,
  description: task.description,
  categoryId: task.categoryId,
  points: task.points,
  policy: task.policy,
  cooldownSeconds: task.cooldownSeconds,
  photoRequired: task.photoRequired,
  photoInstructions: task.photoInstructions,
  textRequired: task.textRequired,
  showOnFeed: task.showOnFeed,
  archived: task.archivedAt !== null,
  removed: task.removedAt !== null,
  suggestedBy: suggestedByName,
  suggestionPending: task.suggestionPending,
});

const AdminTasksPage: FC<PageProps<"/admin/tasks">> = async ({ searchParams }) => {
  const user = await requireUser(userCanManageTasks);
  const query = await searchParams;
  const from = z.uuid().safeParse(query.from).data;

  const [tasks, categories, ownTask] = await Promise.all([
    taskService.listAllTasks(user),
    categoryService.listCategories(user),
    from === undefined ? null : taskService.getOwnTask(user, from),
  ]);

  return (
    <TaskManager
      tasks={tasks.map((item) => toTaskView(item))}
      categories={categories}
      draft={
        ownTask && {
          title: ownTask.title,
          description: ownTask.description,
          categoryId: ownTask.categoryId,
          points: ownTask.points,
        }
      }
    />
  );
};

export default AdminTasksPage;
