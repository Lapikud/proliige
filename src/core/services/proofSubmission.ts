import { photoLimits } from "~/config/photo";
import { type PhotoRef, checkMaySubmit } from "~/domain/proof";
import { taskNotFound, validation } from "~/domain/errors";
import { objectKeyBelongsToUser } from "~/domain/photo";
import { userCanAddOwnTask, userCanSubmitProof } from "~/domain/rules";
import type { Task } from "~/domain/task";
import type { User } from "~/domain/user";
import { guard } from "../guard";
import type { ProofServiceDeps } from "./proofDeps";

export function createProofSubmission({
  proofs,
  tasks,
  photos,
  notifications,
  admins,
  clock,
}: ProofServiceDeps) {
  const checkReviewers = async (reviewerIds: ReadonlyArray<string>) => {
    const requested = [...new Set(reviewerIds)];
    const allAdmins = await admins.listAdmins();
    const adminIds = new Set(allAdmins.map(({ id }) => id));

    if (requested.some((id) => !adminIds.has(id))) {
      throw validation("Reviews can only be requested from admins.");
    }

    return requested;
  };

  const checkPhotos = async (
    user: User,
    task: Task,
    keys: ReadonlyArray<string>,
  ): Promise<ReadonlyArray<PhotoRef>> => {
    const objectKeys = [...new Set(keys)];

    if (objectKeys.length === 0) {
      if (task.photoRequired) {
        throw validation("This task requires at least one photo.");
      }

      return [];
    }

    if (objectKeys.length > photoLimits.maxPhotosPerProof) {
      throw validation(`Attach at most ${photoLimits.maxPhotosPerProof} photos.`);
    }

    if (objectKeys.some((key) => !objectKeyBelongsToUser(key, user.id))) {
      throw validation("That upload does not belong to you.");
    }

    return photos.verifyPhotos(objectKeys);
  };

  const notifyReviewers = (
    user: User,
    proofId: string,
    task: Pick<Task, "id" | "title">,
    reviewerIds: ReadonlyArray<string>,
  ) =>
    notifications.publishMany(
      reviewerIds.map((recipientUserId) => ({
        recipientUserId,
        proofId,
        type: "review_requested" as const,
        title: "Review requested",
        message: `${user.displayName} asked you to review "${task.title}".`,
        taskId: task.id,
      })),
    );

  const submitProof = guard(
    userCanSubmitProof,
    async (
      user,
      input: {
        taskId: string;
        textAnswer?: string;
        textMarkdown?: boolean;
        objectKeys: ReadonlyArray<string>;
        reviewerIds?: ReadonlyArray<string>;
      },
    ) => {
      const task = await tasks.findById(input.taskId);

      if (task === null) {
        throw taskNotFound();
      }

      const standing = await proofs.getStanding({
        taskId: task.id,
        userId: user.id,
      });

      checkMaySubmit(task, standing, clock.now());

      const reviewerIds = await checkReviewers(input.reviewerIds ?? []);

      const verified = await checkPhotos(user, task, input.objectKeys);
      const textAnswer = input.textAnswer?.trim() ?? "";

      if (task.textRequired && textAnswer.length === 0) {
        throw validation("This task requires a written answer.");
      }

      const proof = await proofs.createPendingProof({
        reviewerIds,
        taskId: task.id,
        userId: user.id,
        photos: verified,
        textAnswer: textAnswer || null,
        textMarkdown: input.textMarkdown ?? false,
        now: clock.now(),
      });

      await notifyReviewers(user, proof.id, task, reviewerIds);

      return proof;
    },
  );

  return {
    submitProof,
    listReviewers: guard(userCanSubmitProof, () => admins.listAdmins()),
    requestReviewers: guard(
      userCanSubmitProof,
      async (
        user,
        input: {
          proofId: string;
          reviewerIds: ReadonlyArray<string>;
        },
      ) => {
        const reviewerIds = await checkReviewers(input.reviewerIds);

        if (reviewerIds.length === 0) {
          throw validation("Pick at least one reviewer.");
        }

        const { taskId, addedIds } = await proofs.requestReviewers({
          reviewerIds,
          proofId: input.proofId,
          userId: user.id,
          now: clock.now(),
        });

        const task = await tasks.findById(taskId);

        if (task === null) {
          throw taskNotFound();
        }

        await notifyReviewers(user, input.proofId, task, addedIds);
      },
    ),
    addOwnTask: guard(
      userCanAddOwnTask,
      async (
        user,
        input: {
          title: string;
          description: string;
          categoryId: string;
          points: number;
          objectKeys: ReadonlyArray<string>;
          reviewerIds: ReadonlyArray<string>;
        },
      ) => {
        const task = await tasks.create({
          title: input.title,
          description: input.description,
          categoryId: input.categoryId,
          points: input.points,
          policy: "single_winner",
          cooldownSeconds: null,
          photoRequired: input.objectKeys.length > 0,
          photoInstructions: null,
          textRequired: false,
          createdBy: user.id,
        });

        try {
          return await submitProof(user, {
            taskId: task.id,
            objectKeys: input.objectKeys,
            reviewerIds: input.reviewerIds,
          });
        } catch (error) {
          await tasks.remove(task.id);
          throw error;
        }
      },
    ),
    listMyProofs: guard(userCanSubmitProof, (user) => proofs.listForUser(user.id)),
  };
}
