export type TaskPolicy = "single_winner" | "one_per_user" | "repeatable";

export const taskPolicies: ReadonlyArray<TaskPolicy> = [
  "single_winner",
  "one_per_user",
  "repeatable",
];

export interface Category {
  readonly id: string;
  readonly name: string;
  readonly slug: string;
}

export interface Task {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly categoryId: string;
  readonly points: number;
  readonly policy: TaskPolicy;

  readonly cooldownSeconds: number | null;

  readonly photoRequired: boolean;

  readonly photoInstructions: string | null;
  readonly textRequired: boolean;
  readonly showOnFeed: boolean;
  readonly createdBy: string | null;
  readonly suggestedBy: string | null;
  readonly suggestionPending: boolean;
  readonly archivedAt: Date | null;
  readonly removedAt: Date | null;
  readonly removedBy: string | null;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

export const maxPinnedTimes = 99;

export interface RepeatPlan {
  readonly times: number;
  readonly points: number;
  readonly waitSeconds: number;
}

export function planRepeats(
  { points, policy, cooldownSeconds }: Pick<Task, "points" | "policy" | "cooldownSeconds">,
  pinnedTimes: number,
): RepeatPlan {
  const times = policy === "repeatable" ? Math.max(1, pinnedTimes) : 1;

  return {
    times,
    points: points * times,
    waitSeconds: (cooldownSeconds ?? 0) * (times - 1),
  };
}
