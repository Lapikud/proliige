"use client";

import { ChevronDown } from "lucide-react";
import Image from "next/image";
import { type FC, useState } from "react";
import { useFormContext, useWatch } from "react-hook-form";
import type { RecognitionBadge } from "~/core/ports/recognition";
import { Button } from "../ui/button";
import { CheckboxOption, Field } from "../ui/form";
import { Switch, Textarea } from "../ui/formControls";
import { MarkdownPreview } from "../ui/markdown";
import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover";
import { BadgeCreator } from "./badgeCreator";
import { countOf } from "~/lib/utils";

interface RecognitionValues {
  description: string;
  descriptionMarkdown: boolean;
  badgeIds: Array<string>;
  links: string;
}

export const ContributionFields: FC = () => {
  const { control } = useFormContext<RecognitionValues>();

  const [description, markdown] = useWatch({
    control,
    name: ["description", "descriptionMarkdown"],
  });

  return (
    <div className="flex flex-col gap-2">
      <Field name="description" label="Contribution">
        {(field) => (
          <Textarea
            maxLength={2000}
            placeholder="Describe what they contributed and why it mattered."
            {...field}
          />
        )}
      </Field>
      <Field name="descriptionMarkdown" label="Use markdown" inline>
        {(field) => <Switch {...field} />}
      </Field>
      {markdown && description.trim() && <MarkdownPreview source={description} />}
    </div>
  );
};

export const LinksField: FC = () => (
  <Field name="links" label="Achievement links" hint="Optional.">
    {(field) => (
      <Textarea
        placeholder="Separate with commas or new lines: https://example.com, [Recap](https://example.com/recap)"
        {...field}
      />
    )}
  </Field>
);

interface BadgesFieldProps {
  readonly badges: ReadonlyArray<RecognitionBadge>;
  readonly onCreated: (badge: RecognitionBadge) => void;
}

export const BadgesField: FC<BadgesFieldProps> = ({ badges, onCreated }) => {
  const { control, getValues, setValue } = useFormContext<RecognitionValues>();

  const badgeIds = useWatch({
    control,
    name: "badgeIds",
  });

  const chosen = badges.filter(({ id }) => badgeIds.includes(id));

  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 text-sm font-bold">Badges (optional)</legend>
      <div className="flex flex-wrap items-center gap-2">
        <Popover>
          <PopoverTrigger asChild>
            <Button type="button" variant="outline" disabled={badges.length === 0}>
              {chosenLabel(chosen.length)}
              <ChevronDown aria-hidden />
            </Button>
          </PopoverTrigger>
          <PopoverContent
            aria-label="Available badges"
            className="max-h-64 w-72 gap-1 overflow-y-auto p-2"
          >
            {badges.map((badge) => (
              <CheckboxOption key={badge.id} name="badgeIds" value={badge.id}>
                {badge.imageUrl ? (
                  <Image
                    src={badge.imageUrl}
                    alt=""
                    width={32}
                    height={32}
                    unoptimized
                    className="size-8 rounded-full object-cover"
                  />
                ) : (
                  <span aria-hidden="true" className="size-8 rounded-full bg-muted" />
                )}
                {badge.label}
              </CheckboxOption>
            ))}
          </PopoverContent>
        </Popover>
        <BadgeCreator
          onCreated={(badge) => {
            onCreated(badge);
            setValue("badgeIds", [...getValues("badgeIds"), badge.id], { shouldDirty: true });
          }}
        />
      </div>
      {chosen.length > 0 && (
        <p className="text-xs text-muted-foreground">
          Selected: {chosen.map(({ label }) => label).join(", ")}
        </p>
      )}
      {badges.length === 0 && <p className="text-sm text-muted-foreground">No saved badges yet.</p>}
    </fieldset>
  );
};

export function useBadgeList(saved: ReadonlyArray<RecognitionBadge>) {
  const [badges, setBadges] = useState(saved);

  const addBadge = (badge: RecognitionBadge) => {
    setBadges((current) => [...current, badge].sort((a, b) => a.label.localeCompare(b.label)));
  };

  return {
    badges,
    addBadge,
  };
}

function chosenLabel(count: number): string {
  if (count === 0) {
    return "Choose badges";
  }

  return `${countOf(count, "badge")} selected`;
}
