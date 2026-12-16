import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { ProofWithContext } from "~/core/ports/proof";
import { HistoryRow } from "~/app/(streamed)/admin/review/_components/historyRow";

vi.mock("~/actions/review", () => ({
  unapproveProofAction: vi.fn(),
}));

const entry: ProofWithContext = {
  proof: {
    id: "proof-1",
    taskId: "task-1",
    userId: "member-1",
    status: "approved",
    textAnswer: "I organized the community meetup.",
    textMarkdown: false,
    rejectionReason: null,
    submittedAt: new Date("2026-10-15T10:00:00Z"),
    reviewedAt: new Date("2026-10-15T12:00:00Z"),
    reviewedBy: "reviewer-1",
    hiddenAt: null,
  },
  taskTitle: "Organize a meetup",
  proofPolicy: "one_per_user",
  taskDescription: "",
  ownTask: false,
  categoryId: "category-1",
  taskPoints: 10,
  taskRemoved: false,
  taskRemovedAt: null,
  taskRemovedByName: null,
  pointsReversed: false,
  pointsAwardedAt: new Date("2026-10-15T12:00:00Z"),
  pointsReversedAt: null,
  categoryName: "Culture",
  userDisplayName: "Alex Member",
  photos: [
    {
      id: "photo-1",
      proofId: "proof-1",
      objectKey: "proofs/member-1/photo.jpg",
      contentType: "image/jpeg",
      sizeBytes: 1024,
      uploadedAt: new Date("2026-10-15T10:00:00Z"),
    },
  ],
  requestedReviewers: [],
  reviewedByName: "Sam Reviewer",
  taskShowOnFeed: true,
  openReports: [],
};

describe("review history proof details", () => {
  it("does not offer unapproval for rejected proofs", () => {
    const html = renderToStaticMarkup(
      createElement(HistoryRow, {
        undoable: false,
        entry: {
          ...entry,
          proof: {
            ...entry.proof,
            status: "rejected",
            rejectionReason: "Unapproved: insufficient proof",
          },
          pointsReversed: true,
        },
      }),
    );

    expect(html).toContain("Unapproved: insufficient proof");
    expect(html).not.toContain('aria-label="Unapprove proof by');
  });
});
