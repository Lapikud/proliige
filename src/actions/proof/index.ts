"use server";

import { proofService } from "~/infra";
import { action } from "~/lib/action";
import { ownTaskSchema, proofSchema, requestReviewersSchema } from "./schema";

export const submitProofAction = action(
  proofSchema,
  async (user, proof) => {
    await proofService.submitProof(user, proof);
  },
  { revalidate: ["/tasks"] },
);

export const requestReviewersAction = action(
  requestReviewersSchema,
  async (user, request) => {
    await proofService.requestReviewers(user, request);
  },
  { revalidate: ["/admin/review"] },
);

export const addOwnTaskAction = action(
  ownTaskSchema,
  async (user, ownTask) => {
    await proofService.addOwnTask(user, ownTask);
  },
  { revalidate: ["/admin/review"] },
);
