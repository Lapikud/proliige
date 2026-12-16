import type { FC } from "react";
import { EmptyState } from "~/components/ui/feedback";

interface Props {
  readonly hasFilters: boolean;
  readonly filteredTitle: string;
  readonly title: string;
  readonly description: string;
}

export const EmptyList: FC<Props> = ({ hasFilters, filteredTitle, title, description }) =>
  hasFilters ? (
    <EmptyState
      title={filteredTitle}
      description="Try another word, or clear the search to see everything."
    />
  ) : (
    <EmptyState title={title} description={description} />
  );
