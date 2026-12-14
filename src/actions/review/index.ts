"use server";

import { proofService } from "~/infra";
import { isDomainError } from "~/domain/errors";
import { action } from "~/lib/action";
import { logger } from "~/lib/logging/server";
import {
  approveManySchema,
  approveSchema,
  dismissReportsSchema,
  rejectSchema,
  setProofHiddenSchema,
  undoApprovalSchema,
  unapproveSchema,
} from "./schema";

const revalidate = ["/", "/admin/review", "/proofs", "/tasks"];

export const approveProofAction = action(
  approveSchema,
  async (user, { proofId, edit }) => {
    await proofService.approveProof(user, proofId, edit);
  },
  { revalidate },
);

export const approveProofsAction = action(
  approveManySchema,
  async (user, { proofIds }) => {
    const approvedIds: Array<string> = [];
    const failedIds: Array<string> = [];
    for (const proofId of proofIds) {
      try {
        const result = await proofService.approveProof(user, proofId);
        if (result.alreadyReviewed) failedIds.push(proofId);
        else approvedIds.push(proofId);
      } catch (error) {
        failedIds.push(proofId);
        if (!isDomainError(error)) {
          logger.error("review.bulk_approval_failed", error, {
            proofId,
            operation: "approve",
          });
        }
      }
    }

    return {
      approvedIds,
      // Failed proofs stay selected in the queue for another attempt.
      failedIds,
    };
  },
  { revalidate },
);

export const rejectProofAction = action(
  rejectSchema,
  async (user, { proofId, reason }) => {
    await proofService.rejectProof(user, {
      proofId,
      reason,
    });
  },
  { revalidate },
);

const moderated = [...revalidate, "/api/feed", "/api/leaderboard"];

export const setProofHiddenAction = action(
  setProofHiddenSchema,
  async (user, { proofId, hidden }) => {
    await proofService.setProofHidden(user, proofId, hidden);
  },
  { revalidate: moderated },
);

export const undoApprovalAction = action(
  undoApprovalSchema,
  async (user, { proofIds }) => {
    const undoneIds: Array<string> = [];
    const failedIds: Array<string> = [];
    for (const proofId of proofIds) {
      try {
        await proofService.undoApproval(user, proofId);
        undoneIds.push(proofId);
      } catch (error) {
        failedIds.push(proofId);
        if (!isDomainError(error)) {
          logger.error("review.bulk_undo_failed", error, {
            proofId,
            operation: "undo",
          });
        }
      }
    }

    return {
      undoneIds,
      // The caller must report any approvals that could not be undone.
      failedIds,
    };
  },
  { revalidate: moderated },
);

export const unapproveProofAction = action(
  unapproveSchema,
  async (user, { proofId, reason }) => {
    await proofService.unapproveProof(user, {
      proofId,
      reason: reason || null,
    });
  },
  { revalidate: moderated },
);

export const dismissReportsAction = action(
  dismissReportsSchema,
  async (user, { proofId }) => {
    await proofService.dismissReports(user, proofId);
  },
  { revalidate: ["/admin/review"] },
);
