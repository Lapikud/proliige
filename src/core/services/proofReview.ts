import { approvalUndoWindowMs, type ProofFilters } from "~/domain/proof";
import { forbidden, validation } from "~/domain/errors";
import { userCanManagePixels, userCanReviewProofs } from "~/domain/rules";
import { guard } from "../guard";
import type { OwnTaskEdit } from "../ports/proof";
import type { ProofServiceDeps } from "./proofDeps";
import { requireProof, cleanReason, closeRejected } from "./proofRejection";

export function createProofReview({ proofs, tasks, notifications, clock }: ProofServiceDeps) {
  return {
    listUserProofs: guard(userCanManagePixels, (_user, userId: string) =>
      proofs.listForUser(userId),
    ),
    listPendingProofs: guard(userCanReviewProofs, (_user, filters?: ProofFilters) =>
      proofs.listPending(filters),
    ),
    countMyReviewRequests: guard(userCanReviewProofs, (user) =>
      proofs.countReviewRequests(user.id),
    ),
    countPendingProofs: guard(userCanReviewProofs, () => proofs.countPending()),
    listReviewedProofs: guard(
      userCanReviewProofs,
      (_user, limit: number | undefined = 100, filters?: ProofFilters) =>
        proofs.listReviewed(limit, filters),
    ),
    approveProof: guard(userCanReviewProofs, async (user, proofId: string, edit?: OwnTaskEdit) => {
      const context = await requireProof(proofs, proofId);

      if (context.proof.userId === user.id) {
        throw forbidden("You cannot approve your own proof.");
      }

      if (edit !== undefined && !context.ownTask) {
        throw validation("Only own tasks can be changed on review.");
      }

      const result = await proofs.approve({
        proofId,
        reviewerId: user.id,
        ...(edit && { edit }),
        now: clock.now(),
      });

      if (!result.alreadyReviewed) {
        await notifications.publish({
          recipientUserId: result.proof.userId,
          type: "proof_approved",
          title: "Proof approved",
          message: `"${edit?.title ?? context.taskTitle}" was approved. You earned ${result.pointsAwarded} points.`,
          proofId: result.proof.id,
          taskId: result.proof.taskId,
        });
      }

      return result;
    }),
    rejectProof: guard(
      userCanReviewProofs,
      async (
        user,
        input: {
          proofId: string;
          reason: string | null;
        },
      ) => {
        const context = await requireProof(proofs, input.proofId);

        const reason = cleanReason(input.reason);

        const result = await proofs.reject({
          reason,
          proofId: input.proofId,
          reviewerId: user.id,
          now: clock.now(),
        });

        if (!result.alreadyReviewed) {
          await closeRejected(
            {
              tasks,
              notifications,
            },
            {
              reason,
              proof: result.proof,
              ownTask: context.ownTask,
              title: "Proof rejected",
              outcome: `"${context.taskTitle}" was rejected`,
            },
          );
        }

        return result;
      },
    ),
    undoApproval: guard(userCanReviewProofs, async (_user, proofId: string) => {
      const proof = await proofs.undoApproval({
        proofId,
        approvedSince: new Date(clock.now().getTime() - approvalUndoWindowMs),
      });

      await notifications.remove({
        proofId,
        recipientUserId: proof.userId,
        type: "proof_approved",
      });

      return proof;
    }),
  };
}
