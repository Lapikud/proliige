import Link from "next/link";
import type { FC } from "react";
import type { ProofWithContext } from "~/core/ports/proof";
import type { PublicUserView } from "~/domain/user";
import { AskReviewerDialog } from "./askReviewerDialog";
import { PhotoGallery } from "~/components/proof/photoGallery";
import { Badge } from "~/components/ui/badge";
import { Time } from "~/components/ui/time";
import { photoUrl } from "~/domain/photo";

interface Props {
  entry: ProofWithContext;
  reviewers: ReadonlyArray<PublicUserView>;
}

export const MyProofRow: FC<Props> = ({ entry, reviewers }) => {
  const {
    proof,
    taskTitle,
    ownTask,
    taskPoints,
    taskRemoved,
    pointsReversed,
    categoryName,
    photos,
    requestedReviewers,
    reviewedByName,
  } = entry;

  const notAsked = reviewers.filter(
    ({ id }) => !requestedReviewers.some((asked) => asked.id === id),
  );

  const review = describeReview(
    reviewedByName,
    requestedReviewers.map(({ displayName }) => displayName),
  );

  return (
    <div className="flex flex-col gap-2 px-2 py-3">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          {ownTask || taskRemoved ? (
            <span className="flex flex-wrap items-center gap-x-2 gap-y-1 font-semibold text-foreground">
              <span className="min-w-0 wrap-break-word">{taskTitle}</span>
              {taskRemoved && <Badge>Removed task</Badge>}
            </span>
          ) : (
            <Link
              href={`/tasks/${proof.taskId}`}
              className="font-semibold wrap-break-word text-foreground hover:text-brand-ink"
            >
              {taskTitle}
            </Link>
          )}
          <p className="text-sm text-muted-foreground">
            {categoryName} · submitted <Time value={proof.submittedAt} /> · {review}
          </p>
        </div>
        <Badge
          variant={proof.status === "rejected" ? "neutral" : "points"}
          className="tabular-nums"
        >
          {pointsReversed ? "Points reversed" : `${String(taskPoints)} pts`}
        </Badge>
      </div>

      {proof.status === "rejected" && <Rejection entry={entry} />}

      {proof.status === "pending" && notAsked.length > 0 && (
        <AskReviewerDialog proofId={proof.id} taskTitle={taskTitle} reviewers={notAsked} />
      )}

      <PhotoGallery
        urls={photos.map((item) => photoUrl(proof.id, item.id))}
        alt={`Photos you submitted for ${taskTitle}`}
        size="xs"
      />
    </div>
  );
};

const Rejection: FC<{ entry: ProofWithContext }> = ({ entry: { proof, ownTask, taskRemoved } }) => (
  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-destructive-soft px-3 py-2 text-sm text-foreground/85">
    <p className="min-w-0 whitespace-pre-wrap">
      {proof.rejectionReason ?? "The reviewer left no reason."}
    </p>
    {!taskRemoved && (
      <Link
        href={ownTask ? "/tasks/new" : `/tasks/${proof.taskId}`}
        className="font-semibold text-foreground underline underline-offset-4"
      >
        {ownTask ? "Add it again as an own task" : "Submit again"}
      </Link>
    )}
  </div>
);

function describeReview(reviewedBy: string | null, requested: ReadonlyArray<string>): string {
  if (reviewedBy !== null) {
    return `reviewed by ${reviewedBy}`;
  }

  return requested.length > 0 ? `waiting on ${requested.join(", ")}` : "any reviewer can review it";
}
