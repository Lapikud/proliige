"use client";

import { ListFilter } from "lucide-react";
import { type ComponentProps, type FC, Fragment } from "react";
import type { Filter } from "~/lib/searchQuery";
import { cn } from "~/lib/utils";
import { Button } from "./button";
import { Dialog, DialogHeader, DialogTrigger } from "./dialog";
import {
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuSeparator,
  MenuSub,
  MenuSubContent,
  MenuSubTrigger,
  MenuTrigger,
} from "./menu";
import { SheetContent } from "./sheet";

interface Props {
  readonly filters: ReadonlyArray<Filter>;
  readonly disabled: boolean;
  readonly selectedIn: (filter: Filter) => string | undefined;
  readonly onSelect: (filter: Filter, value: string | undefined) => void;
}

export const FilterMenu: FC<Props> = ({ disabled, ...groups }) => {
  const active = groups.filters.filter(
    (filter) => filter.key !== "sort" && groups.selectedIn(filter) !== undefined,
  ).length;

  return (
    <>
      <Menu>
        <MenuTrigger asChild>
          <FilterButton active={active} disabled={disabled} className="max-md:hidden" />
        </MenuTrigger>
        <MenuContent>
          <FilterSubmenus {...groups} />
        </MenuContent>
      </Menu>
      <Dialog>
        <DialogTrigger asChild>
          <FilterButton active={active} disabled={disabled} className="md:hidden" />
        </DialogTrigger>
        <SheetContent side="bottom" aria-describedby={undefined}>
          <DialogHeader title="Filter" />
          <FilterChoices {...groups} />
        </SheetContent>
      </Dialog>
    </>
  );
};

const FilterButton: FC<ComponentProps<typeof Button> & { readonly active: number }> = ({
  active,
  className,
  ...props
}) => (
  <Button
    type="button"
    variant="outline"
    title="Filter"
    className={cn("shrink-0 max-md:px-3", className)}
    {...props}
  >
    <ListFilter aria-hidden />
    <span className="max-md:sr-only">Filter</span>
    {active > 0 && (
      <span className="rounded-full bg-brand-soft px-2 text-xs text-brand-ink tabular-nums">
        {active}
        <span className="sr-only"> active</span>
      </span>
    )}
  </Button>
);

const FilterSubmenus: FC<Omit<Props, "disabled">> = ({ filters, selectedIn, onSelect }) =>
  filters.map((filter) => {
    const selected = selectedIn(filter);
    const current = filter.options.find(({ value }) => value === selected);

    return (
      <Fragment key={filter.key}>
        {filter.key === "sort" && <MenuSeparator />}
        <MenuSub>
          <MenuSubTrigger>
            {filter.label}
            {current && (
              <span className="ml-auto max-w-32 truncate text-xs font-normal text-brand-ink">
                {current.label}
              </span>
            )}
          </MenuSubTrigger>
          <MenuSubContent>
            {filter.options.map(({ value, label }) => (
              <MenuCheckboxItem
                key={value}
                checked={value === selected}
                onCheckedChange={(checked) => {
                  onSelect(filter, checked ? value : undefined);
                }}
              >
                {label}
              </MenuCheckboxItem>
            ))}
          </MenuSubContent>
        </MenuSub>
      </Fragment>
    );
  });

const FilterChoices: FC<Omit<Props, "disabled">> = ({ filters, selectedIn, onSelect }) =>
  filters.map((filter) => {
    const selected = selectedIn(filter);

    return (
      <fieldset key={filter.key} className="border-0 p-0">
        <legend className="mb-2 text-sm font-bold">{filter.label}</legend>
        <div className="flex flex-wrap gap-2">
          {filter.options.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              aria-pressed={value === selected}
              className={cn(
                "min-h-11 rounded-xl border border-border px-3 text-sm font-semibold",
                value === selected && "border-brand-ink bg-brand-soft text-brand-ink",
              )}
              onClick={() => {
                onSelect(filter, value === selected ? undefined : value);
              }}
            >
              {label}
            </button>
          ))}
        </div>
      </fieldset>
    );
  });
