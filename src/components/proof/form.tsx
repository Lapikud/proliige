"use client";

import { ChevronDown } from "lucide-react";
import { type FC, useState } from "react";
import { useFormContext, useWatch } from "react-hook-form";
import { submitProofAction } from "~/actions/proof";
import { proofSchema } from "~/actions/proof/schema";
import type { PublicUserView } from "~/domain/user";
import { useActionForm } from "~/lib/form";
import { UserAvatar } from "../ui/avatar";
import { Button } from "../ui/button";
import { Checkbox, Switch, Textarea } from "../ui/formControls";
import { MarkdownPreview } from "../ui/markdown";
import { Field, Form, FormActions, FormError } from "../ui/form";
import { PhotoPicker } from "./photoPicker";

interface Props {
  taskId: string;
  points: number;
  photoRequired: boolean;
  photoInstructions: string | null;
  textRequired: boolean;
  reviewers: ReadonlyArray<PublicUserView>;
  onSubmitted: () => void;
}

export const ProofForm: FC<Props> = ({
  taskId,
  points,
  photoRequired,
  photoInstructions,
  textRequired,
  reviewers,
  onSubmitted,
}) => {
  const [proofRef] = useState(() => crypto.randomUUID());
  const [uploading, setUploading] = useState(false);
  const { form, submit, pending } = useActionForm(proofSchema, submitProofAction, {
    defaultValues: {
      taskId,
      textAnswer: "",
      textMarkdown: false,
      objectKeys: [],
      reviewerIds: [],
    },
    onSuccess: onSubmitted,
  });
  const [objectKeys, textAnswer, textMarkdown] = useWatch({
    control: form.control,
    name: ["objectKeys", "textAnswer", "textMarkdown"],
  });
  const missingPhotos = photoRequired && objectKeys.length === 0;
  const missingText = textRequired && textAnswer.trim().length === 0;
  let blocker: string | null = null;
  if (uploading) blocker = "Waiting for photos to upload…";
  else if (missingText) blocker = "Write your answer to submit.";
  else if (missingPhotos) blocker = "Add at least one photo to submit.";

  return (
    <Form
      form={form}
      onSubmit={submit}
      className="gap-5 rounded-2xl border border-border bg-card p-4 shadow-card sm:p-5"
    >
      <h2 className="text-lg font-bold">Submit proof</h2>
      <Field
        name="textAnswer"
        label={
          <>
            Your answer
            {textRequired && (
              <span className="ml-1 text-brand-ink" aria-hidden="true">
                *
              </span>
            )}
          </>
        }
      >
        {(control) => <Textarea required={textRequired} rows={4} maxLength={2000} {...control} />}
      </Field>
      <Field name="textMarkdown" label="Use markdown" inline>
        {(control) => <Switch {...control} />}
      </Field>
      {textMarkdown && textAnswer.trim() && <MarkdownPreview source={textAnswer} />}
      <section className="flex flex-col gap-2">
        <h3 className="text-sm font-bold">
          Photos
          {photoRequired && (
            <span className="ml-1 text-brand-ink" aria-hidden="true">
              *
            </span>
          )}{" "}
          {photoRequired && (
            <span className="font-normal text-muted-foreground">· at least one required</span>
          )}
        </h3>
        <PhotoPicker
          proofRef={proofRef}
          instructions={photoInstructions}
          required={photoRequired}
          onUploadingChange={setUploading}
        />
      </section>
      {reviewers.length > 0 && <ReviewerPicker reviewers={reviewers} />}
      <FormError />
      <FormActions className="justify-end border-t border-border pt-4">
        {blocker && <p className="text-sm text-muted-foreground">{blocker}</p>}
        <Button
          type="submit"
          size="lg"
          className="w-full sm:w-auto"
          disabled={blocker !== null}
          pending={pending}
        >
          {pending ? "Submitting…" : `Submit for ${String(points)} points`}
        </Button>
      </FormActions>
    </Form>
  );
};

export const ReviewerPicker: FC<{ reviewers: ReadonlyArray<PublicUserView> }> = ({ reviewers }) => {
  const { register } = useFormContext<{ reviewerIds: Array<string> }>();

  return (
    <details className="group rounded-xl border border-border">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 px-3 text-sm font-bold [&::-webkit-details-marker]:hidden">
        Notify a reviewer <span className="font-normal text-muted-foreground">· optional</span>
        <ChevronDown
          className="ml-auto size-4 transition-transform group-open:rotate-180"
          aria-hidden
        />
      </summary>
      <fieldset className="flex flex-col gap-2 border-t border-border px-3 py-2">
        <legend className="sr-only">Reviewers</legend>
        <p className="text-xs text-muted-foreground">
          The people you pick are notified; either way it waits in the review queue.
        </p>
        <ul className="flex list-none flex-col gap-1 p-0">
          {reviewers.map((reviewer) => (
            <li key={reviewer.id}>
              <label className="flex min-h-11 cursor-pointer items-center gap-2.5 rounded-xl px-2 text-sm font-bold hover:bg-muted has-checked:bg-brand-soft">
                <Checkbox value={reviewer.id} {...register("reviewerIds")} />
                <UserAvatar name={reviewer.displayName} />
                {reviewer.displayName}
              </label>
            </li>
          ))}
        </ul>
      </fieldset>
    </details>
  );
};
