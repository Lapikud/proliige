"use client";

import { type FC, type ReactNode, useState } from "react";
import { Accordion } from "../ui/accordion";
import { Button } from "../ui/button";
import { EmptyState } from "../ui/feedback";
import { FilterResults } from "../ui/filterBar";

interface Props {
  readonly groupIds: ReadonlyArray<string>;
  readonly query: string;
  readonly onClear: () => void;
  readonly children: ReactNode;
}

export const TaskGroups: FC<Props> = ({ groupIds, query, onClear, children }) => {
  const [collapsed, setCollapsed] = useState<ReadonlySet<string>>(() => new Set());

  if (query.trim() !== "" && groupIds.length === 0) {
    return (
      <FilterResults query={query}>
        <EmptyState
          title="No tasks match your search"
          description="Try another word, or clear the search to see every task."
        >
          <Button variant="outline" onClick={onClear}>
            Clear search
          </Button>
        </EmptyState>
      </FilterResults>
    );
  }

  return (
    <FilterResults query={query}>
      <Accordion
        type="multiple"
        className="flex flex-col gap-4"
        value={groupIds.filter((id) => !collapsed.has(id))}
        onValueChange={(open) => {
          setCollapsed(new Set(groupIds.filter((id) => !open.includes(id))));
        }}
      >
        {children}
      </Accordion>
    </FilterResults>
  );
};
