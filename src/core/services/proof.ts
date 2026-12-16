import type { ProofServiceDeps } from "./proofDeps";
import { createProofModeration } from "./proofModeration";
import { createProofReview } from "./proofReview";
import { createProofSubmission } from "./proofSubmission";

export const createProofService = (deps: ProofServiceDeps) => ({
  ...createProofSubmission(deps),
  ...createProofReview(deps),
  ...createProofModeration(deps),
});
