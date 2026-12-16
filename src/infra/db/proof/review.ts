import { and, eq, gte, isNull } from "drizzle-orm";
import type { ProofRepository } from "~/core/ports/proof";
import { conflict } from "~/domain/errors";
import { alias } from "drizzle-orm/pg-core";
import type { Database } from "../client";
import { pointsLedger } from "../points/model";
import { tasks } from "../task/model";
import { proofs } from "./model";
import { toProof } from "./map";
import { lockTaskOfProof, findProof, rejectProof } from "./lock";

export function createProofReview(
  db: Database,
): Pick<ProofRepository, "approve" | "undoApproval" | "reject"> {
  return {
    async approve({ proofId, reviewerId, edit, now }) {
      return db.transaction(async (tx) => {
        const locked = await lockTaskOfProof(tx, proofId);

        if (locked.removedAt) {
          throw conflict("This task has been removed; proof cannot be approved.");
        }

        const [updated] = await tx
          .update(proofs)
          .set({
            status: "approved",
            reviewedAt: now,
            reviewedBy: reviewerId,
          })
          .where(and(eq(proofs.id, proofId), eq(proofs.status, "pending")))
          .returning();

        if (updated === undefined) {
          return {
            proof: toProof(await findProof(tx, proofId)),
            alreadyReviewed: true,
            pointsAwarded: 0,
          };
        }

        const [task] =
          edit === undefined
            ? await tx
                .select({ points: tasks.points })
                .from(tasks)
                .where(eq(tasks.id, updated.taskId))
                .limit(1)
            : await tx
                .update(tasks)
                .set({
                  ...edit,
                  updatedAt: now,
                })
                .where(eq(tasks.id, updated.taskId))
                .returning({ points: tasks.points });

        const points = task?.points ?? 0;

        await tx.insert(pointsLedger).values({
          points,
          userId: updated.userId,
          proofId: updated.id,
          awardedAt: now,
        });

        return {
          proof: toProof(updated),
          alreadyReviewed: false,
          pointsAwarded: points,
        };
      });
    },

    async undoApproval({ proofId, approvedSince }) {
      return db.transaction(async (tx) => {
        await lockTaskOfProof(tx, proofId);

        const [updated] = await tx
          .update(proofs)
          .set({
            status: "pending",
            reviewedAt: null,
            reviewedBy: null,
          })
          .where(
            and(
              eq(proofs.id, proofId),
              eq(proofs.status, "approved"),
              gte(proofs.reviewedAt, approvedSince),
            ),
          )
          .returning();

        if (updated === undefined) {
          throw conflict("This approval can no longer be undone. Use Unapprove instead.");
        }

        const reversal = alias(pointsLedger, "reversal");

        const [credit] = await tx
          .select({
            id: pointsLedger.id,
            reversalId: reversal.id,
          })
          .from(pointsLedger)
          .leftJoin(reversal, eq(reversal.reversalOf, pointsLedger.id))
          .where(and(eq(pointsLedger.proofId, proofId), isNull(pointsLedger.reversalOf)))
          .limit(1);

        if (credit?.reversalId) {
          throw conflict("These points were already taken back. Use Unapprove instead.");
        }

        if (credit !== undefined) {
          await tx.delete(pointsLedger).where(eq(pointsLedger.id, credit.id));
        }

        return toProof(updated);
      });
    },

    async reject({ proofId, reviewerId, reason, now }) {
      return db.transaction(async (tx) => {
        await lockTaskOfProof(tx, proofId);

        const updated = await rejectProof(tx, {
          proofId,
          reviewerId,
          reason,
          now,
          from: "pending",
        });

        if (updated === undefined) {
          return {
            proof: toProof(await findProof(tx, proofId)),
            alreadyReviewed: true,
          };
        }

        return {
          proof: toProof(updated),
          alreadyReviewed: false,
        };
      });
    },
  };
}
