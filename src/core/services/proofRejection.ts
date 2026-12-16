import { proofNotFound } from "~/domain/errors";
import type { Proof } from "~/domain/proof";
import type { ProofRepository, ProofWithContext } from "../ports/proof";
import type { ProofServiceDeps } from "./proofDeps";

export async function requireProof(
  proofs: Pick<ProofRepository, "findWithContext">,
  proofId: string,
): Promise<ProofWithContext> {
  const found = await proofs.findWithContext(proofId);

  if (found === null) {
    throw proofNotFound();
  }

  return found;
}

export function cleanReason(reason: string | null): string | null {
  const trimmed = reason?.trim() ?? "";

  return trimmed === "" ? null : trimmed;
}

interface Rejection {
  readonly proof: Proof;
  readonly ownTask: boolean;
  readonly title: string;
  readonly outcome: string;
  readonly reason: string | null;
}

export async function closeRejected(
  { tasks, notifications }: Pick<ProofServiceDeps, "tasks" | "notifications">,
  { proof, ownTask, title, outcome, reason }: Rejection,
): Promise<void> {
  if (ownTask) {
    await tasks.setArchived(proof.taskId, true);
  }

  await notifications.publish({
    title,
    recipientUserId: proof.userId,
    type: "proof_rejected",
    message: `${[outcome, reason].filter(Boolean).join(": ")}.`,
    proofId: proof.id,
    taskId: proof.taskId,
  });
}
