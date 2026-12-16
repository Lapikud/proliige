"use client";

import { Command } from "cmdk";
import { Search, X } from "lucide-react";
import {
  type ComponentProps,
  type FC,
  type KeyboardEvent,
  type ReactNode,
  useRef,
  useState,
} from "react";
import {
  type Filter,
  type Suggestion,
  selectedValue,
  suggestTerms,
  withFilter,
} from "~/lib/searchQuery";
import { cn } from "~/lib/utils";
import { FilterMenu } from "./filterMenu";
import { Input } from "./formControls";

interface Props {
  readonly label: string;
  readonly query: string;
  readonly filters: ReadonlyArray<Filter>;
  readonly onQueryChange: (query: string) => void;
  readonly count?: string;
  readonly disabled?: boolean;
  readonly sticky?: boolean;
  readonly className?: string;
  readonly children?: ReactNode;
}

export const FilterBar: FC<Props> = ({
  label,
  query,
  filters,
  onQueryChange,
  count,
  disabled = false,
  sticky = true,
  className,
  children,
}) => {
  const start = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [suggesting, setSuggesting] = useState(false);
  const suggestions = suggesting ? suggestTerms(query, filters) : [];
  const open = suggestions.length > 0;

  const change = (next: string) => {
    if (sticky && start.current && bar.current) {
      const scrolled =
        start.current.getBoundingClientRect().top - bar.current.getBoundingClientRect().top;

      if (scrolled < 0) {
        window.scrollBy(0, scrolled);
      }
    }

    onQueryChange(next);
  };

  const accept = (suggestion: Suggestion) => {
    change(suggestion.query);
    input.current?.focus();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape" && open) {
      event.preventDefault();
    }

    if (event.key === "Escape") {
      setSuggesting(false);
    }

    if (!open || event.key === "Home" || event.key === "End") {
      event.stopPropagation();
    }
  };

  return (
    <>
      {sticky && <div ref={start} className="-mb-5 sm:-mb-6" />}
      <search
        ref={bar}
        aria-label={label}
        className={cn(
          "flex flex-wrap items-center gap-x-2 gap-y-1",
          sticky &&
            "sticky-below-header sticky z-30 -mx-1 border-b border-border bg-background px-1 py-3",
          className,
        )}
      >
        <Command
          label={label}
          shouldFilter={false}
          loop
          vimBindings={false}
          className="relative min-w-48 flex-1 md:min-w-64"
        >
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Command.Input
            asChild
            value={query}
            onValueChange={(next) => {
              setSuggesting(true);
              change(next);
            }}
          >
            <Input
              ref={input}
              aria-label={label}
              aria-expanded={open}
              autoCapitalize="none"
              enterKeyHint="search"
              disabled={disabled}
              placeholder={label}
              className={cn("pr-11 pl-9", count !== undefined && "sm:pr-28")}
              onKeyDown={onKeyDown}
              onBlur={() => {
                setSuggesting(false);
              }}
            />
          </Command.Input>
          <span className="absolute inset-y-0 right-0 flex items-center text-xs text-muted-foreground tabular-nums">
            <output className="max-sm:sr-only">{query !== "" && count}</output>
            {query !== "" && (
              <button
                type="button"
                aria-label="Clear search and filters"
                title="Clear"
                className="inline-flex size-11 items-center justify-center rounded-xl hover:text-foreground"
                onClick={() => {
                  change("");
                  input.current?.focus();
                }}
              >
                <X className="size-4" aria-hidden />
              </button>
            )}
          </span>
          <Command.List
            label="Suggestions"
            hidden={!open}
            className="absolute inset-x-0 top-full z-40 mt-1 rounded-xl border border-border bg-card p-1 shadow-card"
            onMouseDown={(event) => {
              event.preventDefault();
            }}
          >
            {open && (
              <>
                <SuggestionItem
                  value="search"
                  onSelect={() => {
                    setSuggesting(false);
                  }}
                >
                  <span className="min-w-0 truncate font-semibold">{query.trim()}</span>
                  <span className="shrink-0 text-xs text-muted-foreground">Search</span>
                </SuggestionItem>
                {suggestions.map((suggestion) => (
                  <SuggestionItem
                    key={suggestion.term}
                    value={suggestion.term}
                    onSelect={() => {
                      accept(suggestion);
                    }}
                  >
                    <span className="min-w-0 truncate font-semibold">{suggestion.term}</span>
                    <span className="shrink-0 text-xs text-muted-foreground">
                      {suggestion.label}
                    </span>
                  </SuggestionItem>
                ))}
              </>
            )}
          </Command.List>
        </Command>
        <FilterMenu
          filters={filters.filter(({ numeric }) => !numeric)}
          disabled={disabled}
          selectedIn={(filter) => selectedValue(query, filter, filters)}
          onSelect={(filter, value) => {
            change(withFilter(query, filter, value, filters));
          }}
        />
        {children}
      </search>
    </>
  );
};

export const FilterResults: FC<{ readonly query: string; readonly children: ReactNode }> = ({
  query,
  children,
}) => (
  <div className={cn("flex flex-col", query !== "" && "min-h-[calc(100dvh-12rem)]")}>
    {children}
  </div>
);

const SuggestionItem: FC<ComponentProps<typeof Command.Item>> = (props) => (
  <Command.Item
    className="flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-lg px-3 text-sm data-[selected=true]:bg-muted"
    {...props}
  />
);
