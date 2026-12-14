"use client";

import Link from "next/link";
import type { FC } from "react";
import { useState } from "react";
import { toast } from "sonner";
import type { ProofWithContext } from "~/core/ports/proof";
import { formatDateTime, formatRelative } from "~/lib/utils";
import { Undo2 } from "lucide-react";
import { canUndoApproval } from "~/domain/proof";
import { UnapproveDialog } from "../feed/unapproveDialog";
import { PhotoGallery } from "../proof/photoGallery";
import { UserAvatar } from "../ui/avatar";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "../ui/dialog";
import { UserText } from "../ui/markdown";
import { undoApproval } from "./undoApproval";

interface Props {
  entry: ProofWithContext;
}

export const HistoryRow: FC<Props> = ({ entry }) => {
  const [open, setOpen] = useState(false);
  const [unapproving, setUnapproving] = useState(false);
  const [openedAt] = useState(() => new Date());
  const {
    proof,
    taskTitle,
    proofPolicy,
    taskDescription,
    taskPoints,
    taskRemoved,
    taskRemovedAt,
    taskRemovedByName,
    pointsReversed,
    pointsAwardedAt,
    pointsReversedAt,
    ownTask,
    categoryName,
    userDisplayName,
    reviewedByName,
    photos,
    requestedReviewers,
  } = entry;
  const photoUrls = photos.map((photo) => `/api/photos/${proof.id}/${photo.id}`);
  const undoable = proof.reviewedAt !== null && canUndoApproval(proof.reviewedAt, openedAt);

  return (
    <>
      <div className="relative flex items-start gap-3 rounded-xl px-2 py-3 hover:bg-muted">
        <Link
          href={`/users/${proof.userId}`}
          aria-hidden="true"
          tabIndex={-1}
          className="relative z-10"
        >
          <UserAvatar name={userDisplayName} className="size-9 text-xs" />
        </Link>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <p className="text-sm break-words text-foreground">
            <Link
              href={`/users/${proof.userId}`}
              className="relative z-10 font-bold hover:text-brand-ink"
            >
              {userDisplayName}
            </Link>{" "}
            ·{" "}
            <button
              type="button"
              aria-haspopup="dialog"
              aria-label={`View proof details for ${userDisplayName}: ${taskTitle}`}
              onClick={() => {
                setOpen(true);
              }}
              className="text-left after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-ring"
            >
              {taskTitle}
            </button>
            {taskRemoved && (
              <Badge variant="neutral" className="ml-2 align-middle">
                Removed task
              </Badge>
            )}
            {ownTask && (
              <Badge variant="brand" className="ml-2 align-middle">
                Own task
              </Badge>
            )}
          </p>
          <p className="text-xs text-muted-foreground">
            {categoryName} · reviewed by {reviewedByName ?? "a reviewer"}
            {proof.reviewedAt && (
              <>
                {" · "}
                <time dateTime={proof.reviewedAt.toISOString()}>
                  {formatRelative(proof.reviewedAt)}
                </time>
              </>
            )}
          </p>
          {proof.rejectionReason && (
            <p className="mt-1 rounded-xl bg-destructive-soft px-3 py-2 text-sm text-destructive">
              {proof.rejectionReason}
            </p>
          )}
        </div>
        {proof.status === "approved" && (
          <div className="flex shrink-0 flex-col items-end gap-2 self-stretch">
            {pointsReversed && <Badge variant="neutral">Points reversed</Badge>}
            {!pointsReversed && taskPoints > 0 && (
              <Badge variant="points" className="tabular-nums">
                +{taskPoints}
              </Badge>
            )}
            {!pointsReversed && undoable && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="relative z-10 mt-auto cursor-pointer"
                aria-label={`Undo approval of ${taskTitle} by ${userDisplayName}`}
                onClick={() => {
                  undoApproval([proof.id]);
                }}
              >
                <Undo2 aria-hidden="true" />
                Undo
              </Button>
            )}
            {!pointsReversed && !undoable && (
              <UnapproveDialog
                proofId={proof.id}
                taskTitle={taskTitle}
                points={taskPoints}
                open={unapproving}
                onOpenChange={setUnapproving}
                onDone={() => {
                  setUnapproving(false);
                  toast.success(`Unapproved "${taskTitle}". The points were taken back.`);
                }}
                trigger={
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="relative z-10 mt-auto cursor-pointer text-muted-foreground hover:bg-destructive-soft hover:text-destructive"
                    aria-label={`Unapprove proof by ${userDisplayName}: ${taskTitle}`}
                  >
                    Unapprove…
                  </Button>
                }
              />
            )}
          </div>
        )}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[min(90dvh,800px)] overflow-y-auto">
          <header className="flex items-start gap-3">
            <UserAvatar name={userDisplayName} className="size-11 shrink-0" />
            <div className="min-w-0 flex-1">
              <DialogTitle className="text-lg font-bold">Proof audit details</DialogTitle>
              <DialogDescription className="mt-1">
                Submitted by {userDisplayName} for {taskTitle}.
              </DialogDescription>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setOpen(false);
              }}
            >
              Close
            </Button>
          </header>

          <dl className="mt-5 grid gap-4 text-sm sm:grid-cols-2" aria-label="Proof history">
            <AuditField label="Submitted by">{userDisplayName}</AuditField>
            <AuditField label="Task">
              {taskTitle}
              {taskRemoved ? " (removed)" : ""}
            </AuditField>
            <AuditField label="Category">{categoryName}</AuditField>
            <AuditField label="Status">
              <span className="capitalize">{proof.status}</span> ·{" "}
              {proofPolicy.replaceAll("_", " ")}
              {proof.status === "approved" && pointsReversed && " · Points reversed"}
            </AuditField>
            <AuditField label="Submitted">
              <time dateTime={proof.submittedAt.toISOString()}>
                {formatDateTime(proof.submittedAt)}
              </time>
            </AuditField>
            <AuditField label={proof.status === "approved" ? "Approved by" : "Reviewed by"}>
              {reviewedByName ?? "A reviewer"}
              {proof.reviewedAt && (
                <span className="block text-xs text-muted-foreground">
                  <time dateTime={proof.reviewedAt.toISOString()}>
                    {formatDateTime(proof.reviewedAt)}
                  </time>
                </span>
              )}
            </AuditField>
            <AuditField label="Points">
              {proof.status !== "approved" || taskPoints <= 0
                ? "No points awarded"
                : pointsReversed
                  ? `${taskPoints} points; subsequently reversed`
                  : `${taskPoints} points awarded`}
              {pointsAwardedAt && proof.status === "approved" && taskPoints > 0 && (
                <span className="block text-xs text-muted-foreground">
                  Credited{" "}
                  <time dateTime={pointsAwardedAt.toISOString()}>
                    {formatDateTime(pointsAwardedAt)}
                  </time>
                </span>
              )}
              {pointsReversedAt && pointsReversed && (
                <span className="block text-xs text-muted-foreground">
                  Reversed{" "}
                  <time dateTime={pointsReversedAt.toISOString()}>
                    {formatDateTime(pointsReversedAt)}
                  </time>
                </span>
              )}
            </AuditField>
            {taskRemovedAt && (
              <AuditField label="Task removed">
                {taskRemovedByName ?? "An admin"} ·{" "}
                <time dateTime={taskRemovedAt.toISOString()}>{formatDateTime(taskRemovedAt)}</time>
              </AuditField>
            )}
            {ownTask && <AuditField label="Task type">Own task</AuditField>}
            {taskDescription && <AuditField label="Task description">{taskDescription}</AuditField>}
          </dl>

          {proof.textAnswer && (
            <section className="mt-5">
              <h3 className="mb-2 text-sm font-bold">Written answer</h3>
              <UserText
                text={proof.textAnswer}
                markdown={proof.textMarkdown}
                className="rounded-xl border border-border bg-muted px-3 py-3 text-sm leading-relaxed"
              />
            </section>
          )}

          {proof.rejectionReason && (
            <section className="mt-5">
              <h3 className="mb-2 text-sm font-bold">Review note</h3>
              <p className="rounded-xl bg-destructive-soft px-3 py-3 text-sm text-destructive">
                {proof.rejectionReason}
              </p>
            </section>
          )}

          {requestedReviewers.length > 0 && (
            <section className="mt-5">
              <h3 className="mb-2 text-sm font-bold">Reviewers requested</h3>
              <p className="text-sm text-muted-foreground">
                {requestedReviewers.map((reviewer) => reviewer.displayName).join(", ")}
              </p>
            </section>
          )}

          {photoUrls.length > 0 && (
            <section className="mt-5">
              <h3 className="mb-2 text-sm font-bold">Submitted photos ({photoUrls.length})</h3>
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
                    <time dateTime={photo.uploadedAt.toISOString()}>
                      {formatDateTime(photo.uploadedAt)}
                    </time>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <p className="mt-5 border-t border-border pt-3 text-xs text-muted-foreground">
            Proof ID: <code className="break-all">{proof.id}</code>
          </p>
        </DialogContent>
      </Dialog>
    </>
  );
};

const AuditField: FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <div className="min-w-0">
    <dt className="text-xs font-bold tracking-wide text-muted-foreground uppercase">{label}</dt>
    <dd className="mt-1 break-words">{children}</dd>
  </div>
);
