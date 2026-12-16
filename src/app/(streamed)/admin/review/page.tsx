import type { Metadata } from "next";
import type { FC } from "react";
import { Page } from "~/components/ui/page";
import { userCanReviewProofs } from "~/domain/rules";
import { readReviewQuery } from "~/lib/reviewFilters";
import { requireUser } from "~/lib/user";
import { cn } from "~/lib/utils";
import { ReviewFilterBar } from "./_components/filterBar";
import { HistorySection } from "./_components/historySection";
import { PendingSection } from "./_components/pendingSection";
import { QueueTabs } from "./_components/queueTabs";
import { ReportedSection } from "./_components/reportedSection";
import { loadReviews } from "./data";
import styles from "./reviewLayout.module.css";

export const metadata: Metadata = { title: "Reviews" };

const ReviewPage: FC<PageProps<"/admin/review">> = async ({ searchParams }) => {
  const user = await requireUser(userCanReviewProofs);
  const reviewQuery = readReviewQuery(await searchParams);
  const { q: query, view } = reviewQuery;

  const { categories, pending, requested, reported, history, activeView } = await loadReviews(
    user,
    reviewQuery,
  );

  const hasFilters = query !== "";
  const showAll = activeView === "all";

  return (
    <Page
      title="Reviews"
      description="Points are awarded only once a proof is approved."
      className="lg:h-[calc(100dvh-var(--nav-h)-5rem)]"
      actions={
        <ReviewFilterBar
          categories={categories.map(({ name }) => name)}
          query={query}
          view={view}
        />
      }
    >
      <div
        className={cn(
          styles.columns,
          "grid grid-cols-1 gap-6 lg:-mx-3 lg:min-h-0 lg:flex-1 lg:grid-rows-[minmax(0,1fr)]",
        )}
      >
        <section aria-labelledby="pending-heading" className="flex flex-col gap-3 lg:min-h-0">
          <h2 id="pending-heading" className="sr-only">
            Pending proofs
          </h2>
          <QueueTabs
            query={query}
            active={activeView}
            counts={{
              requested: requested.length,
              all: pending.length,
              reported: reported.length,
            }}
          />
          {activeView === "reported" ? (
            <ReportedSection posts={reported} hasFilters={hasFilters} />
          ) : (
            <PendingSection
              key={activeView}
              proofs={showAll ? pending : requested}
              categories={categories}
              showAll={showAll}
              hasFilters={hasFilters}
            />
          )}
        </section>

        <HistorySection history={history} query={query} />
      </div>
    </Page>
  );
};

export default ReviewPage;
