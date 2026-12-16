import type { TaskPolicy } from "~/domain/task";

export interface TaskView {
  id: string;
  title: string;
  description: string;
  categoryId: string;
  categoryName: string;
  points: number;
  policy: TaskPolicy;
  cooldownSeconds: number | null;
  photoRequired: boolean;
  photoInstructions: string | null;
  textRequired: boolean;
  showOnFeed: boolean;
  archived: boolean;
  removed: boolean;
  suggestedBy: string | null;
  suggestionPending: boolean;
}

export type TaskDraft = Pick<TaskView, "title" | "description" | "categoryId" | "points">;

export interface CategoryView {
  id: string;
  name: string;
  slug: string;
}
