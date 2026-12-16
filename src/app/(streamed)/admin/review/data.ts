import "server-only";
import type { ProofWithContext } from "~/core/ports/proof";
import { photoUrl } from "~/domain/photo";
import { canUndoApproval } from "~/domain/proof";
import type { User } from "~/domain/user";
import { categoryService, proofService } from "~/infra";
import { type ReviewQuery, toProofFilters } from "~/lib/reviewFilters";
import type { PendingProofView, ReportedProofView } from "./_components/model";

export const historyLimit = 25;

export async function loadReviews(user: User, { q: query, view }: ReviewQuery) {
  const categories = await categoryService.listCategories(user);
  const filters = toProofFilters(query, categories);

  const [waiting, reviewed, reported] = await Promise.all([
    proofService.listPendingProofs(user, filters),
    proofService.listReviewedProofs(user, historyLimit, filters),
    proofService.listReportedProofs(user, filters),
  ]);

  const pending = waiting.map((entry) => toPendingView(entry, user));
  const requested = pending.filter(({ requestedFromMe }) => requestedFromMe);
  const defaultView = requested.length > 0 ? "requested" : "all";
  const now = new Date();

  return {
    categories,
    pending,
    requested,
    activeView: view ?? defaultView,
    reported: reported.map((entry) => toReportedView(entry)),
    history: reviewed.map((entry) => toReviewedProof(entry, now)),
  };
}

export interface ReviewedProof {
  readonly entry: ProofWithContext;
  readonly undoable: boolean;
}

const toReviewedProof = (entry: ProofWithContext, now: Date): ReviewedProof => ({
  entry,
  undoable: entry.proof.reviewedAt !== null && canUndoApproval(entry.proof.reviewedAt, now),
});

const toPendingView = (
  {
    proof,
    taskTitle,
    taskDescription,
    ownTask,
    categoryId,
    taskPoints,
    categoryName,
    userDisplayName,
    photos,
    requestedReviewers,
  }: ProofWithContext,
  user: User,
): PendingProofView => ({
  taskTitle,
  taskDescription,
  ownTask,
  categoryId,
  categoryName,
  userDisplayName,
  requestedReviewers,
  proofId: proof.id,
  points: taskPoints,
  submittedAt: proof.submittedAt.toISOString(),
  textAnswer: proof.textAnswer,
  textMarkdown: proof.textMarkdown,
  photoUrls: photos.map((item) => photoUrl(proof.id, item.id)),
  requestedFromMe: requestedReviewers.some((reviewer) => reviewer.id === user.id),
});

const toReportedView = ({
  proof,
  taskTitle,
  taskPoints,
  categoryName,
  userDisplayName,
  photos,
  openReports,
}: ProofWithContext): ReportedProofView => ({
  taskTitle,
  categoryName,
  userDisplayName,
  proofId: proof.id,
  points: taskPoints,
  textAnswer: proof.textAnswer,
  textMarkdown: proof.textMarkdown,
  photoUrls: photos.map((item) => photoUrl(proof.id, item.id)),
  hidden: proof.hiddenAt !== null,
  reports: openReports.map((report) => ({
    reporterId: report.reporter.id,
    reporterName: report.reporter.displayName,
    reason: report.reason,
    createdAt: report.createdAt.toISOString(),
  })),
});
