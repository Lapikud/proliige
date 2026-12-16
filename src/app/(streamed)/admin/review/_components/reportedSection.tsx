import type { FC } from "react";
import { EmptyList } from "./emptyList";
import type { ReportedProofView } from "./model";
import { ReportedCard } from "./reportedCard";
import { scrollArea } from "./scrollArea";

interface Props {
  readonly posts: ReadonlyArray<ReportedProofView>;
  readonly hasFilters: boolean;
}

export const ReportedSection: FC<Props> = ({ posts, hasFilters }) => (
  <section tabIndex={0} aria-label="Reported posts" className={scrollArea}>
    {posts.length === 0 && (
      <EmptyList
        hasFilters={hasFilters}
        filteredTitle="No matching reported posts"
        title="No reported posts"
        description="When someone reports a post on the feed, it shows up here."
      />
    )}
    <ul className="flex list-none flex-col gap-3 p-0">
      {posts.map((item) => (
        <li key={item.proofId}>
          <ReportedCard proof={item} />
        </li>
      ))}
    </ul>
  </section>
);
