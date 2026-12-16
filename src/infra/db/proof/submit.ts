import { and, count, eq } from "drizzle-orm";
import type { ProofRepository } from "~/core/ports/proof";
import { standingOf } from "~/domain/completionPolicy";
import { conflict, proofNotFound, validation } from "~/domain/errors";
import type { Database } from "../client";
import { isUniqueViolation, violatedConstraint } from "../errors";
import { proofPhotos, proofReviewRequests, proofs } from "./model";
import { toProof, type ProofRow } from "./map";
import { onlyRow } from "../rows";
import { lockTask } from "../task/lock";
import { listSnapshots } from "./snapshots";
import { checkMaySubmit } from "~/domain/proof";

export function createProofSubmit(
  db: Database,
): Pick<ProofRepository, "createPendingProof" | "requestReviewers"> {
  return {
    async requestReviewers({ proofId, userId, reviewerIds, now }) {
      return db.transaction(async (tx) => {
        const [proof] = await tx
          .select({
            taskId: proofs.taskId,
            status: proofs.status,
          })
          .from(proofs)
          .where(and(eq(proofs.id, proofId), eq(proofs.userId, userId)))
          .for("update")
          .limit(1);

        if (proof === undefined) {
          throw proofNotFound();
        }

        if (proof.status !== "pending") {
          throw conflict("This proof has already been reviewed.");
        }

        const added = await tx
          .insert(proofReviewRequests)
          .values(
            reviewerIds.map((reviewerId) => ({
              proofId,
              reviewerId,
              requestedAt: now,
            })),
          )
          .onConflictDoNothing()
          .returning({ reviewerId: proofReviewRequests.reviewerId });

        return {
          taskId: proof.taskId,
          addedIds: added.map(({ reviewerId }) => reviewerId),
        };
      });
    },

    async createPendingProof({
      taskId,
      userId,
      photos,
      textAnswer = null,
      textMarkdown = false,
      reviewerIds = [],
      now,
    }) {
      return db.transaction(async (tx) => {
        const task = await lockOpenTask(tx, taskId);

        const snapshots = await listSnapshots(tx, taskId);

        checkMaySubmit(task, standingOf(snapshots, userId), now);

        if (task.textRequired && !textAnswer) {
          throw validation("This task requires a written answer.");
        }

        const proofRow = await insertProof(tx, {
          taskId,
          userId,
          textAnswer,
          policy: task.policy,
          status: "pending",
          textMarkdown: textAnswer !== null && textMarkdown,
          submittedAt: now,
        });

        if (photos.length > 0) {
          await tx.insert(proofPhotos).values(
            photos.map((e, position) => ({
              proofId: proofRow.id,
              objectKey: e.objectKey,
              contentType: e.contentType,
              sizeBytes: e.sizeBytes,
              uploadedAt: new Date(now.getTime() + position),
            })),
          );
        }

        if (reviewerIds.length > 0) {
          await tx.insert(proofReviewRequests).values(
            reviewerIds.map((reviewerId) => ({
              reviewerId,
              proofId: proofRow.id,
              requestedAt: now,
            })),
          );
        }

        if (task.photoRequired) {
          await checkHasPhoto(tx, proofRow.id);
        }

        return toProof(proofRow);
      });
    },
  };
}

type Writer = Pick<Database, "insert" | "select">;

async function lockOpenTask(tx: Writer, taskId: string) {
  const task = await lockTask(tx, taskId);

  if (task.removedAt !== null) {
    throw conflict("This task has been removed and no longer accepts proof.");
  }

  return task;
}

async function insertProof(tx: Writer, values: typeof proofs.$inferInsert): Promise<ProofRow> {
  try {
    return onlyRow(await tx.insert(proofs).values(values).returning());
  } catch (error) {
    return translateProofConflict(error);
  }
}

async function checkHasPhoto(tx: Writer, proofId: string): Promise<void> {
  const photos = onlyRow(
    await tx.select({ count: count() }).from(proofPhotos).where(eq(proofPhotos.proofId, proofId)),
  );

  if (photos.count < 1) {
    throw validation("This task requires at least one photo.");
  }
}

const conflictMessages: Record<string, string> = {
  proofs_single_winner_exclusive: "Someone else has already taken this task.",
  proofs_one_pending_per_user: "You already have a proof awaiting review for this task.",
  proofs_one_approved_per_user: "You have already completed this task.",
};

function translateProofConflict(error: unknown): never {
  const message = isUniqueViolation(error)
    ? conflictMessages[violatedConstraint(error) ?? ""]
    : undefined;

  if (message) {
    throw conflict(message);
  }

  throw error;
}
