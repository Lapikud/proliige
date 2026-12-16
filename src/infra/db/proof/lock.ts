import { and, eq } from "drizzle-orm";
import { proofNotFound } from "~/domain/errors";
import type { ProofStatus } from "~/domain/proof";
import type { Database } from "../client";
import { lockTask } from "../task/lock";
import { proofs } from "./model";

export async function findProof(tx: Pick<Database, "select">, proofId: string) {
  const [proof] = await tx.select().from(proofs).where(eq(proofs.id, proofId)).limit(1);

  if (proof === undefined) {
    throw proofNotFound();
  }

  return proof;
}

export async function lockTaskOfProof(tx: Pick<Database, "select">, proofId: string) {
  const proof = await findProof(tx, proofId);

  return lockTask(tx, proof.taskId);
}

interface Rejection {
  readonly proofId: string;
  readonly from: ProofStatus;
  readonly reviewerId: string;
  readonly reason: string | null;
  readonly now: Date;
}

export async function rejectProof(
  tx: Pick<Database, "update">,
  { proofId, from, reviewerId, reason, now }: Rejection,
) {
  const [rejected] = await tx
    .update(proofs)
    .set({
      status: "rejected",
      rejectionReason: reason,
      reviewedAt: now,
      reviewedBy: reviewerId,
    })
    .where(and(eq(proofs.id, proofId), eq(proofs.status, from)))
    .returning();

  return rejected;
}
