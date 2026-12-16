import { isOnFeed, type ProofFilters } from "~/domain/proof";
import { postNotOnFeed } from "~/domain/errors";
import { userCanModeratePosts, userCanReportPosts } from "~/domain/rules";
import { guard } from "../guard";
import type { ProofServiceDeps } from "./proofDeps";
import { requireProof, cleanReason, closeRejected } from "./proofRejection";

export function createProofModeration({
  proofs,
  tasks,
  notifications,
  admins,
  clock,
}: ProofServiceDeps) {
  return {
    listReportedProofs: guard(userCanModeratePosts, (_user, filters?: ProofFilters) =>
      proofs.listReported(filters),
    ),
    setProofHidden: guard(userCanModeratePosts, (user, proofId: string, hidden: boolean) =>
      proofs.setHidden({
        proofId,
        hidden,
        hiddenBy: user.id,
        now: clock.now(),
      }),
    ),
    unapproveProof: guard(
      userCanModeratePosts,
      async (
        user,
        input: {
          proofId: string;
          reason: string | null;
        },
      ) => {
        const context = await requireProof(proofs, input.proofId);

        const reason = cleanReason(input.reason);

        const result = await proofs.unapprove({
          proofId: input.proofId,
          reviewerId: user.id,
          reason: reason ? `Unapproved: ${reason}` : "Unapproved",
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
              title: "Proof unapproved",
              outcome: `"${context.taskTitle}" was unapproved and its points were taken back`,
            },
          );
        }

        return result;
      },
    ),
    reportProof: guard(
      userCanReportPosts,
      async (
        user,
        input: {
          proofId: string;
          reason: string;
        },
      ) => {
        const context = await proofs.findWithContext(input.proofId);

        if (context === null || !isOnFeed(context.proof, { showOnFeed: context.taskShowOnFeed })) {
          throw postNotOnFeed();
        }

        const result = await proofs.report({
          proofId: input.proofId,
          reporterId: user.id,
          reason: input.reason.trim(),
          now: clock.now(),
        });

        if (result.created) {
          const allAdmins = await admins.listAdmins();
          const recipients = allAdmins.filter(({ id }) => id !== user.id);

          await notifications.publishMany(
            recipients.map(({ id }) => ({
              recipientUserId: id,
              type: "proof_reported" as const,
              title: "Post reported",
              message: `${user.displayName} reported "${context.taskTitle}" by ${context.userDisplayName}.`,
              proofId: context.proof.id,
              taskId: context.proof.taskId,
            })),
          );
        }

        return result;
      },
    ),
    dismissReports: guard(userCanModeratePosts, (user, proofId: string) =>
      proofs.dismissReports({
        proofId,
        resolvedBy: user.id,
        now: clock.now(),
      }),
    ),
  };
}
