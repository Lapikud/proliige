"use client";

import { type FC, useState } from "react";
import { toast } from "sonner";
import { requestReviewersAction } from "~/actions/proof";
import { requestReviewersSchema } from "~/actions/proof/schema";
import type { PublicUserView } from "~/domain/user";
import { useActionForm } from "~/lib/form";
import { Button } from "~/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTrigger } from "~/components/ui/dialog";
import { Form, FormActions, FormError } from "~/components/ui/form";
import { ReviewerOptions } from "~/components/proof/form";

interface Props {
  proofId: string;
  taskTitle: string;
  reviewers: ReadonlyArray<PublicUserView>;
}

export const AskReviewerDialog: FC<Props> = ({ proofId, taskTitle, reviewers }) => {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="self-start">
          Ask a reviewer
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader
          title="Ask a reviewer"
          description={`The people you pick are notified about "${taskTitle}".`}
        />
        <AskReviewerForm
          proofId={proofId}
          reviewers={reviewers}
          onAsked={() => {
            setOpen(false);
            toast.success("Review requested.");
          }}
        />
      </DialogContent>
    </Dialog>
  );
};

interface AskReviewerFormProps {
  proofId: string;
  reviewers: ReadonlyArray<PublicUserView>;
  onAsked: () => void;
}

const AskReviewerForm: FC<AskReviewerFormProps> = ({ proofId, reviewers, onAsked }) => {
  const { form, submit, pending } = useActionForm(requestReviewersSchema, requestReviewersAction, {
    defaultValues: {
      proofId,
      reviewerIds: [],
    },
    onSuccess: onAsked,
  });

  const problem = form.formState.errors.reviewerIds?.message;

  return (
    <Form form={form} onSubmit={submit} className="mt-4">
      <fieldset className="border-0 p-0">
        <legend className="sr-only">Reviewers</legend>
        <ReviewerOptions reviewers={reviewers} />
      </fieldset>
      {problem && (
        <p role="alert" className="text-sm text-destructive">
          {problem}
        </p>
      )}
      <FormError />
      <FormActions className="justify-end">
        <Button type="submit" pending={pending}>
          {pending ? "Asking…" : "Ask for a review"}
        </Button>
      </FormActions>
    </Form>
  );
};
