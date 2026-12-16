import { ListPlus } from "lucide-react";
import Link from "next/link";
import type { FC } from "react";
import type { ProofWithContext } from "~/core/ports/proof";
import { PhotoGallery } from "../proof/photoGallery";
import { Button } from "../ui/button";
import { UserText } from "../ui/markdown";
import { AuditDialog, AuditField, AuditSection } from "./auditDialog";
import { Time } from "../ui/time";
import { photoUrl } from "~/domain/photo";

interface Props {
  entry: ProofWithContext;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const ProofAudit: FC<Props> = ({ entry, open, onOpenChange }) => {
  const { proof, taskTitle, userDisplayName, photos, requestedReviewers } = entry;
  const photoUrls = photos.map((photo) => photoUrl(proof.id, photo.id));

  return (
    <AuditDialog
      open={open}
      onOpenChange={onOpenChange}
      person={userDisplayName}
      title="Proof audit details"
      description={`Submitted by ${userDisplayName} for ${taskTitle}.`}
      idLabel="Proof ID"
      id={proof.id}
    >
      <ProofHistory entry={entry} />

      {proof.textAnswer && (
        <AuditSection title="Written answer">
          <UserText
            text={proof.textAnswer}
            markdown={proof.textMarkdown}
            className="rounded-xl border border-border bg-muted px-3 py-3 text-sm leading-relaxed"
          />
        </AuditSection>
      )}

      {proof.rejectionReason && (
        <AuditSection title="Review note">
          <p className="rounded-xl bg-destructive-soft px-3 py-3 text-sm text-destructive">
            {proof.rejectionReason}
          </p>
        </AuditSection>
      )}

      {requestedReviewers.length > 0 && (
        <AuditSection title="Reviewers requested">
          <p className="text-sm text-muted-foreground">
            {requestedReviewers.map((reviewer) => reviewer.displayName).join(", ")}
          </p>
        </AuditSection>
      )}

      {photoUrls.length > 0 && (
        <AuditSection title={`Submitted photos (${photoUrls.length})`}>
          <PhotoGallery
            urls={photoUrls}
            alt={`Proof submitted by ${userDisplayName}`}
            size="md"
            layout="grid"
          />
          <ul className="mt-3 flex list-none flex-col gap-1 p-0 text-xs text-muted-foreground">
            {photos.map((photo) => (
              <li key={photo.id}>
                {photo.contentType} · {photo.sizeBytes.toLocaleString()} bytes · uploaded{" "}
                <Time value={photo.uploadedAt} format="exact" />
              </li>
            ))}
          </ul>
        </AuditSection>
      )}
    </AuditDialog>
  );
};

interface EntryProps {
  readonly entry: ProofWithContext;
}

const ProofHistory: FC<EntryProps> = ({ entry }) => {
  const {
    proof,
    taskTitle,
    proofPolicy,
    taskDescription,
    taskRemoved,
    taskRemovedAt,
    taskRemovedByName,
    pointsReversed,
    ownTask,
    categoryName,
    userDisplayName,
  } = entry;

  return (
    <dl className="mt-5 grid gap-4 text-sm sm:grid-cols-2" aria-label="Proof history">
      <AuditField label="Submitted by">{userDisplayName}</AuditField>
      <AuditField label="Task">
        {taskTitle}
        {taskRemoved ? " (removed)" : ""}
      </AuditField>
      <AuditField label="Category">{categoryName}</AuditField>
      <AuditField label="Status">
        <span className="capitalize">{proof.status}</span> · {proofPolicy.replaceAll("_", " ")}
        {proof.status === "approved" && pointsReversed && " · Points reversed"}
      </AuditField>
      <AuditField label="Submitted">
        <Time value={proof.submittedAt} format="exact" />
      </AuditField>
      <ReviewedField entry={entry} />
      <PointsField entry={entry} />
      {taskRemovedAt && (
        <AuditField label="Task removed">
          {taskRemovedByName ?? "An admin"} · <Time value={taskRemovedAt} format="exact" />
        </AuditField>
      )}
      {ownTask && <OwnTaskField proof={proof} />}
      {taskDescription && <AuditField label="Task description">{taskDescription}</AuditField>}
    </dl>
  );
};

const ReviewedField: FC<EntryProps> = ({ entry: { proof, reviewedByName } }) => (
  <AuditField label={proof.status === "approved" ? "Approved by" : "Reviewed by"}>
    {reviewedByName ?? "A reviewer"}
    {proof.reviewedAt && (
      <span className="block text-xs text-muted-foreground">
        <Time value={proof.reviewedAt} format="exact" />
      </span>
    )}
  </AuditField>
);

const PointsField: FC<EntryProps> = ({
  entry: { proof, taskPoints, pointsReversed, pointsAwardedAt, pointsReversedAt },
}) => {
  const pointsLabel = describePoints(
    proof.status === "approved" ? taskPoints : 0,
    pointsReversed ? taskPoints : null,
  );

  return (
    <AuditField label="Points">
      {pointsLabel}
      {pointsAwardedAt && taskPoints > 0 && (
        <span className="block text-xs text-muted-foreground">
          Credited <Time value={pointsAwardedAt} format="exact" />
        </span>
      )}
      {pointsReversedAt && pointsReversed && (
        <span className="block text-xs text-muted-foreground">
          Reversed <Time value={pointsReversedAt} format="exact" />
        </span>
      )}
    </AuditField>
  );
};

const OwnTaskField: FC<{ proof: ProofWithContext["proof"] }> = ({ proof }) => (
  <AuditField label="Task type">
    Own task
    {proof.status === "approved" && (
      <Button asChild size="sm" variant="outline" className="mt-2 flex w-fit">
        <Link href={`/admin/tasks?from=${proof.taskId}`}>
          <ListPlus aria-hidden />
          Add to task list
        </Link>
      </Button>
    )}
  </AuditField>
);

function describePoints(awarded: number, reversed: number | null): string {
  if (reversed !== null) {
    return `${String(reversed)} points; subsequently reversed`;
  }

  return awarded > 0 ? `${String(awarded)} points awarded` : "No points awarded";
}
