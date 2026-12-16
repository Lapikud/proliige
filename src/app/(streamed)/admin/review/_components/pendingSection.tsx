import type { FC } from "react";
import type { Category } from "~/domain/task";
import { EmptyList } from "./emptyList";
import type { PendingProofView } from "./model";
import { ReviewQueue } from "./queue";

interface Props {
  readonly proofs: ReadonlyArray<PendingProofView>;
  readonly categories: ReadonlyArray<Category>;
  readonly showAll: boolean;
  readonly hasFilters: boolean;
}

const nothingPending = {
  title: "Nothing to review",
  description: "New proofs will appear here as members submit them.",
};

const nothingRequested = {
  title: "No review requests",
  description: "When a member asks you to review a proof, it shows up here.",
};

export const PendingSection: FC<Props> = ({ proofs, categories, showAll, hasFilters }) => (
  <ReviewQueue proofs={proofs} categories={categories}>
    {proofs.length === 0 && (
      <EmptyList
        hasFilters={hasFilters}
        filteredTitle="No matching proofs"
        {...(showAll ? nothingPending : nothingRequested)}
      />
    )}
  </ReviewQueue>
);
