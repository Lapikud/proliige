import { and, eq, isNull } from "drizzle-orm";
import type { ProofRepository } from "~/core/ports/proof";
import { conflict, postNotOnFeed } from "~/domain/errors";
import { isOnFeed } from "~/domain/proof";
import type { Database } from "../client";
import { pointsLedger } from "../points/model";
import { proofReports, proofs } from "./model";
import { toProof } from "./map";
import { reverseCredits } from "../points/reversal";
import { lockTask } from "../task/lock";
import { lockTaskOfProof, findProof, rejectProof } from "./lock";
import { hiddenValues } from "../hidden";

type Moderation = Pick<ProofRepository, "setHidden" | "unapprove" | "report" | "dismissReports">;

export function createProofModeration(db: Database): Moderation {
  return {
    async setHidden({ proofId, hidden, hiddenBy, now }) {
      return db.transaction(async (tx) => {
        const [updated] = await tx
          .update(proofs)
          .set(
            hiddenValues({
              hidden,
              hiddenBy,
              now,
            }),
          )
          .where(and(eq(proofs.id, proofId), eq(proofs.status, "approved")))
          .returning();

        if (updated === undefined) {
          await findProof(tx, proofId);

          throw conflict("Only approved proofs are on the feed.");
        }

        if (hidden) {
          await resolveReports(tx, {
            proofId,
            now,
            resolvedBy: hiddenBy,
          });
        }

        return toProof(updated);
      });
    },

    async unapprove({ proofId, reviewerId, reason, now }) {
      return db.transaction(async (tx) => {
        await lockTaskOfProof(tx, proofId);

        const updated = await rejectProof(tx, {
          proofId,
          reviewerId,
          reason,
          now,
          from: "approved",
        });

        if (updated === undefined) {
          return {
            proof: toProof(await findProof(tx, proofId)),
            alreadyReviewed: true,
          };
        }

        await reverseCredits(tx, eq(pointsLedger.proofId, proofId), now);

        await resolveReports(tx, {
          proofId,
          now,
          resolvedBy: reviewerId,
        });

        return {
          proof: toProof(updated),
          alreadyReviewed: false,
        };
      });
    },

    async report({ proofId, reporterId, reason, now }) {
      return db.transaction(async (tx) => {
        const [ref] = await tx
          .select({ taskId: proofs.taskId })
          .from(proofs)
          .where(eq(proofs.id, proofId))
          .limit(1);

        if (ref === undefined) {
          throw postNotOnFeed();
        }

        const task = await lockTask(tx, ref.taskId);

        const [proof] = await tx
          .select({
            status: proofs.status,
            hiddenAt: proofs.hiddenAt,
          })
          .from(proofs)
          .where(eq(proofs.id, proofId))
          .for("update")
          .limit(1);

        if (proof === undefined || !isOnFeed(proof, task)) {
          throw postNotOnFeed();
        }

        const inserted = await tx
          .insert(proofReports)
          .values({
            proofId,
            reporterId,
            reason,
            createdAt: now,
          })
          .onConflictDoNothing()
          .returning({ id: proofReports.id });

        return { created: inserted.length > 0 };
      });
    },

    async dismissReports({ proofId, resolvedBy, now }) {
      await resolveReports(db, {
        proofId,
        resolvedBy,
        now,
      });
    },
  };
}

interface Resolution {
  readonly proofId: string;
  readonly resolvedBy: string;
  readonly now: Date;
}

async function resolveReports(
  tx: Pick<Database, "update">,
  { proofId, resolvedBy, now }: Resolution,
): Promise<void> {
  await tx
    .update(proofReports)
    .set({
      resolvedAt: now,
      resolvedBy,
    })
    .where(and(eq(proofReports.proofId, proofId), isNull(proofReports.resolvedAt)));
}
