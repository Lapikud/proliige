"use client";

import type { FC } from "react";
import { rejectProofAction } from "~/actions/review";
import { rejectSchema } from "~/actions/review/schema";
import { useActionForm } from "~/lib/form";
import { Button } from "~/components/ui/button";
import { Field, Form, FormActions, FormError } from "~/components/ui/form";
import { Textarea } from "~/components/ui/formControls";

interface Props {
  proofId: string;
  onRejected: () => void;
  onCancel: () => void;
}

export const RejectForm: FC<Props> = ({ proofId, onRejected, onCancel }) => {
  const { form, submit, pending } = useActionForm(rejectSchema, rejectProofAction, {
    defaultValues: {
      proofId,
      reason: "",
    },
    onSuccess: onRejected,
  });

  return (
    <Form form={form} onSubmit={submit}>
      <Field
        name="reason"
        label="Reason"
        hint="The pixel sees this. Say what was missing so they can submit again."
      >
        {(control) => <Textarea rows={2} autoFocus {...control} />}
      </Field>
      <FormError />
      <FormActions>
        <Button type="submit" variant="danger" disabled={pending}>
          {pending ? "Rejecting…" : "Confirm rejection"}
        </Button>
        <Button type="button" variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
      </FormActions>
    </Form>
  );
};
