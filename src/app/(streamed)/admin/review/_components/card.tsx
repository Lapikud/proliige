"use client";

import { GitPullRequest } from "lucide-react";
import { type FC, type Ref, type RefObject, useImperativeHandle, useRef, useState } from "react";
import { approveProofAction } from "~/actions/review";
import { approveSchema } from "~/actions/review/schema";
import type { ProofStatus } from "~/domain/proof";
import type { Category } from "~/domain/task";
import { useActionForm } from "~/lib/form";
import { ProofStatusBadge } from "./statusBadge";
import { PhotoGallery } from "~/components/proof/photoGallery";
import { Badge } from "~/components/ui/badge";
import { Card, CardContent } from "~/components/ui/card";
import { Form } from "~/components/ui/form";
import { Checkbox } from "~/components/ui/formControls";
import { ClampedText } from "~/components/feed/clampedText";
import { UserText } from "~/components/ui/markdown";
import type { PendingProofView } from "./model";
import { ApproveFields } from "./approveFields";
import { RejectForm } from "./rejectForm";
import { approvedToast } from "./undoApproval";
import { ReviewerList } from "./reviewers";
import { Time } from "~/components/ui/time";

interface Props {
  proof: PendingProofView;
  categories: ReadonlyArray<Category>;
  ref?: Ref<ReviewCardHandle>;
  selected?: boolean;
  onSelectedChange?: (selected: boolean) => void;
  onReviewed?: () => void;
}

export interface ReviewCardHandle {
  focus: () => void;
  approve: () => void;
  reject: () => void;
}

type Stage = "reviewing" | "rejecting" | Exclude<ProofStatus, "pending">;

export const ReviewCard: FC<Props> = ({
  proof,
  categories,
  ref,
  selected = false,
  onSelectedChange,
  onReviewed,
}) => {
  const [stage, setStage] = useState<Stage>("reviewing");
  const headingRef = useRef<HTMLHeadingElement>(null);

  const { form, submit, pending } = useActionForm(approveSchema, approveProofAction, {
    defaultValues: {
      proofId: proof.proofId,
      ...(proof.ownTask && {
        edit: {
          title: proof.taskTitle,
          description: proof.taskDescription,
          categoryId: proof.categoryId,
          points: proof.points,
        },
      }),
    },
    onSuccess: (_data, { edit }) => {
      onReviewed?.();
      setStage("approved");

      approvedToast(`Approved "${edit?.title ?? proof.taskTitle}" for ${proof.userDisplayName}.`, [
        proof.proofId,
      ]);
    },
  });

  const reviewing = stage === "reviewing" && !pending;

  useImperativeHandle(ref, () => ({
    focus: () => headingRef.current?.focus(),
    approve: () => {
      if (reviewing) {
        submit();
      }
    },
    reject: () => {
      if (reviewing) {
        setStage("rejecting");
      }
    },
  }));

  if (stage === "approved" || stage === "rejected") {
    return (
      <Card>
        <CardContent className="flex items-center gap-3">
          <ProofStatusBadge status={stage} />
          <p className="text-sm text-muted-foreground">
            {proof.userDisplayName} · {proof.taskTitle}
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="overflow-hidden">
      <CardContent className="flex flex-col gap-4">
        <ProofHeading
          proof={proof}
          selected={selected}
          headingRef={headingRef}
          {...(onSelectedChange && { onSelectedChange })}
        />

        {proof.ownTask && proof.taskDescription && (
          <p className="text-sm leading-relaxed wrap-break-word whitespace-pre-wrap text-foreground/85">
            {proof.taskDescription}
          </p>
        )}

        {proof.textAnswer && <Answer text={proof.textAnswer} markdown={proof.textMarkdown} />}

        <PhotoGallery
          urls={proof.photoUrls}
          alt={`Photos submitted by ${proof.userDisplayName}`}
          layout="grid"
        />

        <ReviewerList requested={proof.requestedReviewers} status="pending" reviewedByName={null} />

        {stage === "rejecting" ? (
          <RejectForm
            proofId={proof.proofId}
            onRejected={() => {
              onReviewed?.();
              setStage("rejected");
            }}
            onCancel={() => {
              setStage("reviewing");
            }}
          />
        ) : (
          <Form form={form} onSubmit={submit} className="gap-3">
            <ApproveFields
              ownTask={proof.ownTask}
              categories={categories}
              pending={pending}
              onReject={() => {
                setStage("rejecting");
              }}
            />
          </Form>
        )}
      </CardContent>
    </Card>
  );
};

interface ProofHeadingProps {
  readonly proof: PendingProofView;
  readonly selected: boolean;
  readonly headingRef: RefObject<HTMLHeadingElement | null>;
  readonly onSelectedChange?: (selected: boolean) => void;
}

const ProofHeading: FC<ProofHeadingProps> = ({ proof, selected, headingRef, onSelectedChange }) => (
  <div className="flex items-start gap-3">
    {onSelectedChange && (
      <Checkbox
        className="mt-1 shrink-0"
        aria-label={`Select ${proof.taskTitle} by ${proof.userDisplayName}`}
        checked={selected}
        onChange={(event) => {
          onSelectedChange(event.target.checked);
        }}
      />
    )}
    <GitPullRequest aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-success" />
    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
      <h3 ref={headingRef} tabIndex={-1} className="text-base font-bold text-foreground">
        {proof.taskTitle}
      </h3>
      <p className="text-xs text-muted-foreground">
        <span className="font-bold text-foreground">{proof.userDisplayName}</span> ·{" "}
        {proof.ownTask && "Own task, suggests "}
        <span className="font-mono">{proof.points} pts</span> · {proof.categoryName} ·{" "}
        <Time value={proof.submittedAt} />
      </p>
    </div>
    {proof.requestedFromMe && (
      <Badge variant="pending" className="shrink-0 font-bold">
        Review requested
      </Badge>
    )}
  </div>
);

interface AnswerProps {
  readonly text: string;
  readonly markdown: boolean;
}

const Answer: FC<AnswerProps> = ({ text, markdown }) => {
  const [open, setOpen] = useState(false);

  return (
    <div className="rounded-xl border border-border bg-muted px-4 py-3 text-sm leading-relaxed">
      {open ? (
        <UserText text={text} markdown={markdown} />
      ) : (
        <ClampedText
          text={text}
          markdown={markdown}
          onMore={() => {
            setOpen(true);
          }}
        />
      )}
    </div>
  );
};
