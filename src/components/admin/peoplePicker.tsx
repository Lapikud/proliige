"use client";

import { type FC, useState } from "react";
import { useFormContext, useWatch } from "react-hook-form";
import type { PublicUserView } from "~/domain/user";
import { Button } from "../ui/button";
import { CheckboxOption } from "../ui/form";
import { Input } from "../ui/formControls";

interface Props {
  readonly people: ReadonlyArray<PublicUserView>;
}

export const PeoplePicker: FC<Props> = ({ people }) => {
  const { control, setValue } = useFormContext<{ recipientIds: Array<string> }>();

  const chosen = useWatch({
    control,
    name: "recipientIds",
  });

  const [search, setSearch] = useState("");
  const query = search.trim().toLowerCase();
  const shown = people.filter(({ displayName }) => displayName.toLowerCase().includes(query));
  const shownIds = new Set(shown.map(({ id }) => id));
  const allChosen = shown.every(({ id }) => chosen.includes(id));

  return (
    <fieldset className="flex flex-col gap-2 border-0 p-0">
      <legend className="mb-1.5 text-sm font-bold">
        Recognize{" "}
        <span className="font-normal text-muted-foreground">· {chosen.length} selected</span>
      </legend>
      {people.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nobody is eligible for recognition yet.</p>
      ) : (
        <>
          <Input
            type="search"
            aria-label="Search people"
            placeholder="Search people"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
            }}
          />
          {shown.length > 0 && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="self-start"
              onClick={() => {
                setValue(
                  "recipientIds",
                  allChosen
                    ? chosen.filter((id) => !shownIds.has(id))
                    : [...new Set([...chosen, ...shownIds])],
                  { shouldDirty: true },
                );
              }}
            >
              {allChosen
                ? "Clear selection"
                : `Select all ${String(shown.length)}${query && " shown"}`}
            </Button>
          )}
          <ul className="flex max-h-48 list-none flex-col overflow-y-auto rounded-xl border border-border p-1">
            {shown.map((person) => (
              <li key={person.id}>
                <CheckboxOption name="recipientIds" value={person.id} className="font-normal">
                  {person.displayName}
                </CheckboxOption>
              </li>
            ))}
          </ul>
        </>
      )}
    </fieldset>
  );
};
