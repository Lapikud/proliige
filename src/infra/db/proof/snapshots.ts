import { eq } from "drizzle-orm";
import type { ProofSnapshot } from "~/domain/completionPolicy";
import type { Database } from "../client";
import { proofs } from "./model";

export const snapshotColumns = {
  userId: proofs.userId,
  status: proofs.status,
  reviewedAt: proofs.reviewedAt,
};

export const listSnapshots = (
  db: Pick<Database, "select">,
  taskId: string,
): Promise<Array<ProofSnapshot>> =>
  db.select(snapshotColumns).from(proofs).where(eq(proofs.taskId, taskId));
