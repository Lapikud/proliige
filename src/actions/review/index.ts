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

const revalidate = ["/", "/admin/review", "/tasks"];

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
    const { done, failed } = await runEach(
      proofIds,
      "review.bulk_approval_failed",
      async (proofId) => {
        const result = await proofService.approveProof(user, proofId);

        return !result.alreadyReviewed;
      },
    );

    return {
      approvedIds: done,
      failedIds: failed,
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
    const { done, failed } = await runEach(proofIds, "review.bulk_undo_failed", async (proofId) => {
      await proofService.undoApproval(user, proofId);

      return true;
    });

    return {
      undoneIds: done,
      failedIds: failed,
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

async function runEach(
  proofIds: ReadonlyArray<string>,
  failureEvent: string,
  run: (proofId: string) => Promise<boolean>,
) {
  const attempt = async (proofId: string) => {
    try {
      return await run(proofId);
    } catch (error) {
      if (!isDomainError(error)) {
        logger.error(failureEvent, error, { proofId });
      }

      return false;
    }
  };

  const results = await Array.fromAsync(proofIds.values().map(attempt));

  return {
    done: proofIds.filter((_, index) => results[index]),
    failed: proofIds.filter((_, index) => !results[index]),
  };
}
