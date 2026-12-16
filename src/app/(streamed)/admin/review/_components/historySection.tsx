import type { FC } from "react";
import { Accordion, GroupAccordionItem, GroupTitle } from "~/components/ui/accordion";
import { reviewHref } from "~/lib/reviewFilters";
import { historyLimit, type ReviewedProof } from "../data";
import { EmptyList } from "./emptyList";
import { HistoryRow } from "./historyRow";
import { scrollArea } from "./scrollArea";

interface Props {
  readonly history: ReadonlyArray<ReviewedProof>;
  readonly query: string;
}

export const HistorySection: FC<Props> = ({ history, query }) => {
  const historyGroups = (["approved", "rejected"] as const)
    .map((status) => ({
      status,
      title: status === "approved" ? "Approved" : "Rejected",
      entries: history.filter(({ entry }) => entry.proof.status === status),
    }))
    .filter((group) => group.entries.length > 0);

  return (
    <section aria-labelledby="history-heading" className="flex flex-col gap-3 lg:min-h-0">
      <h2
        id="history-heading"
        className="flex min-h-11 items-center justify-between gap-2 border-b border-border text-lg font-bold lg:mx-3"
      >
        Recently reviewed
        {history.length >= historyLimit && (
          <span className="text-xs font-normal text-muted-foreground">Last {historyLimit}</span>
        )}
      </h2>
      <section tabIndex={0} aria-labelledby="history-heading" className={scrollArea}>
        {history.length === 0 && (
          <EmptyList
            hasFilters={query !== ""}
            filteredTitle="No matching reviewed proofs"
            title="No reviewed proofs"
            description="No proofs have been reviewed yet."
          />
        )}
        <Accordion
          key={reviewHref(query)}
          type="multiple"
          className="flex flex-col gap-4"
          defaultValue={historyGroups.map((group) => group.status)}
        >
          {historyGroups.map((group) => (
            <GroupAccordionItem
              key={group.status}
              value={group.status}
              heading="h3"
              title={
                <GroupTitle name={group.title} count={group.entries.length} className="text-base" />
              }
            >
              <ul className="list-none px-2 py-1">
                {group.entries.map(({ entry, undoable }) => (
                  <li key={entry.proof.id} className="border-b border-border/70 last:border-b-0">
                    <HistoryRow entry={entry} undoable={undoable} />
                  </li>
                ))}
              </ul>
            </GroupAccordionItem>
          ))}
        </Accordion>
      </section>
    </section>
  );
};
