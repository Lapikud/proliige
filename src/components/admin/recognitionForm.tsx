"use client";

import { useState, type SubmitEvent } from "react";
import Image from "next/image";
import { ChevronDown } from "lucide-react";
import { publishRecognitionAction, updateRecognitionAction } from "~/actions/recognition";
import type { AchievementLink, RecognitionBadge } from "~/core/ports/recognition";
import { useAction } from "~/lib/form";
import { Button } from "~/components/ui/button";
import { Checkbox, Input, Label, Switch, Textarea } from "~/components/ui/formControls";
import { ErrorState } from "~/components/ui/feedback";
import { Popover, PopoverContent, PopoverTrigger } from "~/components/ui/popover";
import { MarkdownPreview } from "~/components/ui/markdown";
import { formatLinks, parseLinks } from "~/lib/achievementLinks";
import { BadgeCreator } from "./badgeCreator";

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
  recipients: ReadonlyArray<{ id: string; displayName: string }>;
  badges: ReadonlyArray<RecognitionBadge>;
  editing?: RecognitionEditing;
  onPublished?: () => void;
  onSaved?: (saved: RecognitionSaved) => void;
  onBadgeCreated?: (badge: RecognitionBadge) => void;
}

export function RecognitionForm({
  recipients,
  badges,
  editing,
  onPublished,
  onSaved,
  onBadgeCreated,
}: Props) {
  const [availableBadges, setAvailableBadges] = useState([...badges]);
  const [recipientIds, setRecipientIds] = useState<Array<string>>([]);
  const [recipientSearch, setRecipientSearch] = useState("");
  const [description, setDescription] = useState(editing?.description ?? "");
  const [descriptionMarkdown, setDescriptionMarkdown] = useState(
    editing?.descriptionMarkdown ?? false,
  );
  const [points, setPoints] = useState(String(editing?.points ?? 5));
  const [badgeIds, setBadgeIds] = useState<Array<string>>(() =>
    badges.filter(({ label }) => editing?.badgeLabels.includes(label)).map(({ id }) => id),
  );
  const [badgePickerOpen, setBadgePickerOpen] = useState(false);
  const [links, setLinks] = useState(editing ? formatLinks(editing.links) : "");
  const update = useAction(updateRecognitionAction, {
    onSuccess: (_data, input) => {
      onSaved?.({
        description: input.description,
        descriptionMarkdown: input.descriptionMarkdown,
        links: input.links,
        badges: availableBadges.filter(({ id }) => input.badgeIds.includes(id)),
      });
    },
  });
  const publish = useAction(publishRecognitionAction, {
    onSuccess: () => {
      setRecipientIds([]);
      setRecipientSearch("");
      setDescription("");
      setDescriptionMarkdown(false);
      setPoints("5");
      setBadgeIds([]);
      setLinks("");
      onPublished?.();
    },
  });

  const action = editing ? update : publish;

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const parsedLinks = parseLinks(links);
    if (editing) {
      update.run({
        id: editing.id,
        description,
        descriptionMarkdown,
        badgeIds,
        links: parsedLinks,
      });

      return;
    }
    publish.run({
      recipientIds,
      description,
      descriptionMarkdown,
      points: Number(points),
      badgeIds,
      links: parsedLinks,
    });
  };

  const addBadge = (badge: RecognitionBadge) => {
    setAvailableBadges((current) =>
      [...current, badge].sort((a, b) => a.label.localeCompare(b.label)),
    );
    setBadgeIds((current) => [...current, badge.id]);
    onBadgeCreated?.(badge);
  };

  const shownRecipients = recipients.filter(({ displayName }) =>
    displayName.toLowerCase().includes(recipientSearch.trim().toLowerCase()),
  );
  const shownIds = new Set(shownRecipients.map(({ id }) => id));
  const allShownSelected =
    shownRecipients.length > 0 && shownRecipients.every(({ id }) => recipientIds.includes(id));

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      {editing ? (
        <p className="text-sm">
          Recognizing <span className="font-bold">{editing.recipientName}</span>
        </p>
      ) : (
        <fieldset className="flex flex-col gap-2 border-0 p-0">
          <legend className="mb-1.5 text-sm font-bold">
            Recognize{" "}
            <span className="font-normal text-muted-foreground">
              · {recipientIds.length} selected
            </span>
          </legend>
          {recipients.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nobody is eligible for recognition yet.</p>
          ) : (
            <>
              <Input
                type="search"
                aria-label="Search people"
                placeholder="Search people"
                value={recipientSearch}
                onChange={(event) => {
                  setRecipientSearch(event.target.value);
                }}
              />
              {shownRecipients.length > 0 && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="self-start"
                  onClick={() => {
                    setRecipientIds((current) =>
                      allShownSelected
                        ? current.filter((id) => !shownIds.has(id))
                        : [...new Set([...current, ...shownIds])],
                    );
                  }}
                >
                  {allShownSelected
                    ? "Clear selection"
                    : recipientSearch.trim()
                      ? `Select all ${shownRecipients.length} shown`
                      : `Select all ${recipients.length}`}
                </Button>
              )}
              <ul className="flex max-h-48 list-none flex-col overflow-y-auto rounded-xl border border-border p-1">
                {shownRecipients.map((recipient) => (
                  <li key={recipient.id}>
                    <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-2 hover:bg-muted">
                      <Checkbox
                        checked={recipientIds.includes(recipient.id)}
                        onChange={(event) => {
                          setRecipientIds((current) =>
                            event.target.checked
                              ? [...current, recipient.id]
                              : current.filter((id) => id !== recipient.id),
                          );
                        }}
                      />
                      <span className="text-sm">{recipient.displayName}</span>
                    </label>
                  </li>
                ))}
              </ul>
            </>
          )}
        </fieldset>
      )}
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="recognition-description">Contribution</Label>
        <Textarea
          id="recognition-description"
          required
          maxLength={2000}
          value={description}
          onChange={(event) => {
            setDescription(event.target.value);
          }}
          placeholder="Describe what they contributed and why it mattered."
        />
        <div className="mt-1 flex items-center gap-2">
          <Switch
            id="recognition-markdown"
            checked={descriptionMarkdown}
            onChange={(event) => {
              setDescriptionMarkdown(event.target.checked);
            }}
          />
          <Label htmlFor="recognition-markdown">Use markdown</Label>
        </div>
        {descriptionMarkdown && description.trim() && <MarkdownPreview source={description} />}
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="recognition-points">Points</Label>
        <Input
          id="recognition-points"
          type="number"
          min="1"
          max="100000"
          step="1"
          required
          disabled={editing !== undefined}
          aria-describedby={editing ? "recognition-points-hint" : undefined}
          value={points}
          onChange={(event) => {
            setPoints(event.target.value);
          }}
        />
        {editing && (
          <p id="recognition-points-hint" className="text-xs text-muted-foreground">
            To change points, take this recognition back and publish a new one.
          </p>
        )}
      </div>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-bold">Badges (optional)</legend>
        <div className="flex flex-wrap items-center gap-2">
          <Popover open={badgePickerOpen} onOpenChange={setBadgePickerOpen}>
            <PopoverTrigger asChild>
              <Button type="button" variant="outline" disabled={availableBadges.length === 0}>
                {badgeIds.length === 0
                  ? "Choose badges"
                  : `${badgeIds.length} badge${badgeIds.length === 1 ? "" : "s"} selected`}
                <ChevronDown aria-hidden />
              </Button>
            </PopoverTrigger>
            <PopoverContent
              role="group"
              aria-label="Available badges"
              className="max-h-64 w-72 gap-1 overflow-y-auto p-2"
            >
              {availableBadges.map((badge) => (
                <label
                  key={badge.id}
                  className="flex cursor-pointer items-center gap-2 rounded-lg p-2 hover:bg-muted"
                >
                  <Checkbox
                    checked={badgeIds.includes(badge.id)}
                    onChange={(event) => {
                      setBadgeIds((current) =>
                        event.target.checked
                          ? [...current, badge.id]
                          : current.filter((id) => id !== badge.id),
                      );
                    }}
                  />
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
                  <span className="text-sm font-bold">{badge.label}</span>
                </label>
              ))}
            </PopoverContent>
          </Popover>
          <BadgeCreator onCreated={addBadge} />
        </div>
        {badgeIds.length > 0 && (
          <p className="text-xs text-muted-foreground">
            Selected:{" "}
            {availableBadges
              .filter(({ id }) => badgeIds.includes(id))
              .map(({ label }) => label)
              .join(", ")}
          </p>
        )}
        {availableBadges.length === 0 && (
          <p className="text-sm text-muted-foreground">No saved badges yet. Add one below.</p>
        )}
      </fieldset>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="recognition-links">Achievement links (optional)</Label>
        <Textarea
          id="recognition-links"
          value={links}
          onChange={(event) => {
            setLinks(event.target.value);
          }}
          placeholder={
            "Separate with commas or new lines: https://example.com, [Recap](https://example.com/recap)"
          }
        />
      </div>
      {action.error && <ErrorState description={action.error} />}
      <Button
        type="submit"
        disabled={!editing && recipientIds.length === 0}
        pending={action.pending}
      >
        {publishLabel(editing !== undefined, action.pending, recipientIds.length)}
      </Button>
    </form>
  );
}

function publishLabel(editing: boolean, pending: boolean, count: number): string {
  if (editing) return pending ? "Saving…" : "Save changes";
  if (pending) return "Publishing…";

  return count > 1 ? `Recognize ${String(count)} people` : "Publish recognition";
}
