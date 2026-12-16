"use client";

import type { FC } from "react";
import { updateRecognitionAction } from "~/actions/recognition";
import { updateRecognitionSchema } from "~/actions/recognition/schema";
import type { AchievementLink, RecognitionBadge } from "~/core/ports/recognition";
import { formatLinks } from "~/lib/achievementLinks";
import { useActionForm } from "~/lib/form";
import { Button } from "../ui/button";
import { Form, FormError } from "../ui/form";
import { BadgesField, ContributionFields, LinksField, useBadgeList } from "./recognitionFields";

export interface RecognitionEditing {
  id: string;
  recipientName: string;
  description: string;
  descriptionMarkdown: boolean;
  points: number;
  badgeLabels: ReadonlyArray<string>;
  links: ReadonlyArray<AchievementLink>;
}

export interface RecognitionSaved {
  description: string;
  descriptionMarkdown: boolean;
  links: ReadonlyArray<AchievementLink>;
  badges: ReadonlyArray<RecognitionBadge>;
}

interface Props {
  readonly editing: RecognitionEditing;
  readonly badges: ReadonlyArray<RecognitionBadge>;
  readonly onSaved: (saved: RecognitionSaved) => void;
}

export const RecognitionEditForm: FC<Props> = ({ editing, badges: saved, onSaved }) => {
  const { badges, addBadge } = useBadgeList(saved);

  const { form, submit, pending } = useActionForm(
    updateRecognitionSchema,
    updateRecognitionAction,
    {
      defaultValues: {
        id: editing.id,
        description: editing.description,
        descriptionMarkdown: editing.descriptionMarkdown,
        badgeIds: saved
          .filter(({ label }) => editing.badgeLabels.includes(label))
          .map(({ id }) => id),
        links: formatLinks(editing.links),
      },
      onSuccess: (_data, { badgeIds, description, descriptionMarkdown, links }) => {
        onSaved({
          description,
          descriptionMarkdown,
          links,
          badges: badges.filter(({ id }) => badgeIds.includes(id)),
        });
      },
    },
  );

  return (
    <Form form={form} onSubmit={submit}>
      <p className="text-sm">
        Recognizing <span className="font-bold">{editing.recipientName}</span>
      </p>
      <ContributionFields />
      <BadgesField badges={badges} onCreated={addBadge} />
      <LinksField />
      <FormError />
      <Button type="submit" pending={pending}>
        {pending ? "Saving…" : "Save changes"}
      </Button>
    </Form>
  );
};
