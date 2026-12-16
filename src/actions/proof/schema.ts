import { z } from "zod";
import { photoLimits } from "~/config/photo";
import { pointsSchema } from "~/actions/task/schema";
import { textUpTo } from "~/actions/text";

const reviewerIds = z.array(z.uuid()).max(10, "Ask at most 10 reviewers.");

const objectKeys = z
  .array(z.string().min(1))
  .max(photoLimits.maxPhotosPerProof, `Attach at most ${photoLimits.maxPhotosPerProof} photos.`);

export const proofSchema = z.object({
  taskId: z.uuid(),
  textAnswer: textUpTo(2000, "your answer"),
  textMarkdown: z.boolean(),
  objectKeys,
  reviewerIds,
});

export const ownTaskSchema = z.object({
  title: textUpTo(120, "the title").min(1, "Say what you did."),
  description: textUpTo(2000, "the description"),
  categoryId: z.uuid("Pick a category."),
  points: pointsSchema,
  objectKeys,
  reviewerIds,
});

export const requestReviewersSchema = z.object({
  proofId: z.uuid(),
  reviewerIds: reviewerIds.min(1, "Pick at least one reviewer."),
});

export type ProofValues = z.infer<typeof proofSchema>;
