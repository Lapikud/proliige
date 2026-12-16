"use client";

import { ChevronDown } from "lucide-react";
import { type ComponentProps, type FC, useEffect, useState } from "react";
import { type UseFormReturn, useWatch } from "react-hook-form";
import { z } from "zod";
import { submitProofAction } from "~/actions/proof";
import { proofSchema } from "~/actions/proof/schema";
import type { PublicUserView } from "~/domain/user";
import { useActionForm } from "~/lib/form";
import { UserAvatar } from "../ui/avatar";
import { Button } from "../ui/button";
import { Switch, Textarea } from "../ui/formControls";
import { MarkdownPreview } from "../ui/markdown";
import { CheckboxOption, Field, Form, FormActions, FormError } from "../ui/form";
import { PhotoPicker } from "./photoPicker";

const draftSchema = z.object({
  textAnswer: z.string(),
  textMarkdown: z.boolean(),
});

interface ReviewersProps {
  reviewers: ReadonlyArray<PublicUserView>;
}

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
  const draftKey = `proof-draft:${taskId}`;
  const [uploading, setUploading] = useState(false);

  const { form, submit, pending } = useActionForm(proofSchema, submitProofAction, {
    defaultValues: {
      taskId,
      textAnswer: "",
      textMarkdown: false,
      objectKeys: [],
      reviewerIds: [],
    },
    onSuccess: () => {
      sessionStorage.removeItem(draftKey);
      onSubmitted();
    },
  });

  const [objectKeys, textAnswer, textMarkdown] = useWatch({
    control: form.control,
    name: ["objectKeys", "textAnswer", "textMarkdown"],
  });

  useDraft(draftKey, form);

  const missingPhotos = photoRequired && objectKeys.length === 0;
  const missingText = textRequired && textAnswer.trim().length === 0;
  const blocker = findBlocker(uploading, missingText, missingPhotos);

  const photos = (
    <PhotoSection
      instructions={photoInstructions}
      required={photoRequired}
      onUploadingChange={setUploading}
    />
  );

  return (
    <Form
      form={form}
      onSubmit={submit}
      className="gap-5 rounded-2xl border border-border bg-card p-4 shadow-card sm:p-5"
    >
      <h2 className="text-lg font-bold">Submit proof</h2>
      {photoRequired && photos}
      <Field
        name="textAnswer"
        label={
          <>
            Your answer
            {textRequired && <RequiredMark />}
          </>
        }
      >
        {(control) => <Textarea required={textRequired} rows={4} maxLength={2000} {...control} />}
      </Field>
      <Field name="textMarkdown" label="Use markdown" inline>
        {(control) => <Switch {...control} />}
      </Field>
      {textMarkdown && textAnswer.trim() && <MarkdownPreview source={textAnswer} />}
      {!photoRequired && photos}
      <ReviewerPicker reviewers={reviewers} />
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
          {pending ? "Submitting…" : `Submit for ${points} pts`}
        </Button>
      </FormActions>
    </Form>
  );
};

const RequiredMark: FC = () => (
  <span className="ml-1 text-brand-ink" aria-hidden="true">
    *
  </span>
);

type PhotoSectionProps = ComponentProps<typeof PhotoPicker>;

const PhotoSection: FC<PhotoSectionProps> = ({ instructions, required, onUploadingChange }) => (
  <section className="flex flex-col gap-2">
    <h3 className="text-sm font-bold">
      Photos
      {required && <RequiredMark />}{" "}
      {required && (
        <span className="font-normal text-muted-foreground">· at least one required</span>
      )}
    </h3>
    <PhotoPicker
      instructions={instructions}
      required={required}
      onUploadingChange={onUploadingChange}
    />
  </section>
);

export const ReviewerPicker: FC<ReviewersProps> = ({ reviewers }) =>
  reviewers.length > 0 && (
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
        <ReviewerOptions reviewers={reviewers} />
      </fieldset>
    </details>
  );

export const ReviewerOptions: FC<ReviewersProps> = ({ reviewers }) => (
  <ul className="flex list-none flex-col gap-1 p-0">
    {reviewers.map((reviewer) => (
      <li key={reviewer.id}>
        <CheckboxOption name="reviewerIds" value={reviewer.id}>
          <UserAvatar name={reviewer.displayName} />
          {reviewer.displayName}
        </CheckboxOption>
      </li>
    ))}
  </ul>
);

function useDraft(draftKey: string, form: UseFormReturn<z.infer<typeof proofSchema>>) {
  const [textAnswer, textMarkdown] = useWatch({
    control: form.control,
    name: ["textAnswer", "textMarkdown"],
  });

  useEffect(() => {
    const saved = draftSchema.safeParse(JSON.parse(sessionStorage.getItem(draftKey) ?? "null"));

    if (saved.success) {
      form.setValue("textAnswer", saved.data.textAnswer);
      form.setValue("textMarkdown", saved.data.textMarkdown);
    }
  }, [draftKey, form]);

  useEffect(() => {
    if (textAnswer.trim()) {
      sessionStorage.setItem(
        draftKey,
        JSON.stringify({
          textAnswer,
          textMarkdown,
        }),
      );
    } else {
      sessionStorage.removeItem(draftKey);
    }
  }, [draftKey, textAnswer, textMarkdown]);
}

function findBlocker(uploading: boolean, missingText: boolean, missingPhotos: boolean) {
  if (uploading) {
    return "Waiting for photos to upload…";
  }

  if (missingText) {
    return "Write your answer to submit.";
  }

  return missingPhotos ? "Add at least one photo to submit." : null;
}
