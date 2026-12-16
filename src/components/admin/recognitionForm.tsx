"use client";

import type { FC } from "react";
import { useWatch } from "react-hook-form";
import { publishRecognitionAction } from "~/actions/recognition";
import { publishRecognitionSchema } from "~/actions/recognition/schema";
import type { RecognitionBadge } from "~/core/ports/recognition";
import type { PublicUserView } from "~/domain/user";
import { useActionForm } from "~/lib/form";
import { Button } from "../ui/button";
import { Field, Form, FormError } from "../ui/form";
import { Input } from "../ui/formControls";
import { PeoplePicker } from "./peoplePicker";
import { BadgesField, ContributionFields, LinksField, useBadgeList } from "./recognitionFields";

interface Props {
  readonly recipients: ReadonlyArray<PublicUserView>;
  readonly recipient?: PublicUserView;
  readonly badges: ReadonlyArray<RecognitionBadge>;
  readonly onPublished: () => void;
}

export const RecognitionForm: FC<Props> = ({
  recipients,
  recipient,
  badges: saved,
  onPublished,
}) => {
  const { badges, addBadge } = useBadgeList(saved);

  const { form, submit, pending } = useActionForm(
    publishRecognitionSchema,
    publishRecognitionAction,
    {
      defaultValues: {
        recipientIds: recipient ? [recipient.id] : [],
        description: "",
        descriptionMarkdown: false,
        points: 5,
        badgeIds: [],
        links: "",
      },
      onSuccess: () => {
        form.reset();
        onPublished();
      },
    },
  );

  const recipientIds = useWatch({
    control: form.control,
    name: "recipientIds",
  });

  return (
    <Form form={form} onSubmit={submit}>
      {recipient ? (
        <p className="text-sm">
          Recognizing <span className="font-bold">{recipient.displayName}</span>
        </p>
      ) : (
        <PeoplePicker people={recipients} />
      )}
      <ContributionFields />
      <Field name="points" label="Points" options={{ valueAsNumber: true }}>
        {(control) => <Input type="number" min={1} max={100_000} step={1} {...control} />}
      </Field>
      <BadgesField badges={badges} onCreated={addBadge} />
      <LinksField />
      <FormError />
      <Button type="submit" disabled={recipientIds.length === 0} pending={pending}>
        {publishLabel(pending, recipientIds.length)}
      </Button>
    </Form>
  );
};

function publishLabel(pending: boolean, count: number): string {
  if (pending) {
    return "Publishing…";
  }

  return count > 1 ? `Recognize ${String(count)} people` : "Publish recognition";
}
