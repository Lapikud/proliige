import { completionPolicy } from "~/domain/completionPolicy";
import type { ProofStatus } from "~/domain/proof";
import type { TaskPolicy } from "~/domain/task";

export const describeTaskPolicy = (policy: TaskPolicy): string => completionPolicy(policy).label;

interface Availability {
  readonly archived: boolean;
  readonly takenByAnother: boolean;
  readonly cooldownUntil: Date | null;
  readonly now: Date;
}

export function describeUnavailability(
  { archived, takenByAnother, cooldownUntil, now }: Availability,
  formatDate: (date: Date) => string,
): string | null {
  if (archived) {
    return "This task is archived and no longer accepts proof.";
  }

  if (takenByAnother) {
    return "Someone else has already taken this task.";
  }

  if (cooldownUntil !== null && cooldownUntil > now) {
    return `You can submit proof again on ${formatDate(cooldownUntil)}.`;
  }

  return null;
}

export type TaskAvailability = "open" | "pending" | "done" | "taken" | "cooldown";

export const canStillDo = (availability: TaskAvailability): boolean =>
  availability !== "done" && availability !== "taken";

interface Standing {
  readonly policy: TaskPolicy;
  readonly userProofStatus: ProofStatus | null;
  readonly takenByAnother: boolean;
  readonly userCooldownUntil: Date | null;
}

export function taskAvailability(
  { policy, userProofStatus, takenByAnother, userCooldownUntil }: Standing,
  now: Date,
): TaskAvailability {
  if (userProofStatus === "pending") {
    return "pending";
  }

  if (takenByAnother) {
    return "taken";
  }

  if (userCooldownUntil !== null && userCooldownUntil > now) {
    return "cooldown";
  }

  if (userProofStatus === "approved" && policy !== "repeatable") {
    return "done";
  }

  return "open";
}
