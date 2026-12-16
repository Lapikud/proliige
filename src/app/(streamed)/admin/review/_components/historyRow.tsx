"use client";

import Link from "next/link";
import { type FC, useState } from "react";
import type { ProofWithContext } from "~/core/ports/proof";
import { Undo2 } from "lucide-react";
import { UnapproveButton } from "~/components/feed/unapproveButton";
import { UserAvatar } from "~/components/ui/avatar";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { ProofAudit } from "~/components/review/proofAudit";
import { undoApproval } from "./undoApproval";
import { Time } from "~/components/ui/time";

interface Props {
  readonly entry: ProofWithContext;
  readonly undoable: boolean;
}

export const HistoryRow: FC<Props> = ({ entry, undoable }) => {
  const [open, setOpen] = useState(false);

  const { proof, taskTitle, taskRemoved, ownTask, categoryName, userDisplayName, reviewedByName } =
    entry;

  return (
    <>
      <div className="relative flex items-start gap-3 rounded-xl px-2 py-3">
        <Link
          href={`/users/${proof.userId}`}
          aria-hidden="true"
          tabIndex={-1}
          className="relative z-10"
        >
          <UserAvatar name={userDisplayName} className="size-9 text-xs" />
        </Link>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <p className="text-sm wrap-break-word text-foreground">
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
              className="open-row text-left after:inset-0"
            >
              {taskTitle}
            </button>{" "}
            {taskRemoved && (
              <Badge variant="neutral" className="align-middle">
                Removed task
              </Badge>
            )}{" "}
            {ownTask && (
              <Badge variant="brand" className="align-middle">
                Own task
              </Badge>
            )}
          </p>
          <p className="text-xs text-muted-foreground">
            {categoryName} · reviewed by {reviewedByName ?? "a reviewer"}
            {proof.reviewedAt && (
              <>
                {" · "}
                <Time value={proof.reviewedAt} />
              </>
            )}
          </p>
          {proof.rejectionReason && (
            <p className="mt-1 rounded-xl bg-destructive-soft px-3 py-2 text-sm text-destructive">
              {proof.rejectionReason}
            </p>
          )}
        </div>
        {proof.status === "approved" && <Approved entry={entry} undoable={undoable} />}
      </div>

      <ProofAudit entry={entry} open={open} onOpenChange={setOpen} />
    </>
  );
};

const Approved: FC<Props> = ({ entry, undoable }) => {
  const { proof, taskTitle, taskPoints, pointsReversed, userDisplayName } = entry;

  if (pointsReversed) {
    return (
      <div className="flex shrink-0 flex-col items-end gap-2 self-stretch">
        <Badge variant="neutral">Points reversed</Badge>
      </div>
    );
  }

  return (
    <div className="flex shrink-0 flex-col items-end gap-2 self-stretch">
      {taskPoints > 0 && (
        <Badge variant="points" className="tabular-nums">
          +{taskPoints}
        </Badge>
      )}
      {undoable ? (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          title="Undo approval"
          className="relative z-10 mt-auto cursor-pointer"
          aria-label={`Undo approval of ${taskTitle} by ${userDisplayName}`}
          onClick={() => {
            undoApproval([proof.id]);
          }}
        >
          <Undo2 aria-hidden="true" />
        </Button>
      ) : (
        <UnapproveButton
          proofId={proof.id}
          taskTitle={taskTitle}
          points={taskPoints}
          label={`Unapprove proof by ${userDisplayName}: ${taskTitle}`}
          className="relative z-10 mt-auto cursor-pointer"
        />
      )}
    </div>
  );
};
