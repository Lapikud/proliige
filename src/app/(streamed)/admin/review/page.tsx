import type { Metadata } from "next";
import Link from "next/link";
import type { FC } from "react";
import { ReviewCard } from "~/components/review/card";
import { ReviewFilters } from "~/components/review/filters";
import { ReviewFilterPopover } from "~/components/review/filterPopover";
import type { PendingProofView, ReportedProofView } from "~/components/review/model";
import { ReportedCard } from "~/components/review/reportedCard";
import { HistoryRow } from "~/components/review/historyRow";
import { Accordion, GroupAccordionItem } from "~/components/ui/accordion";
import { EmptyState } from "~/components/ui/feedback";
import { Page } from "~/components/ui/page";
import type { ProofWithContext } from "~/core/ports/proof";
import { categoryService, proofService } from "~/infra";
import { userCanReviewProofs } from "~/domain/rules";
import type { User } from "~/domain/user";
import { requireUser } from "~/lib/user";
import { readReviewQuery, reviewHref } from "~/lib/reviewFilters";
import { cn } from "~/lib/utils";
import styles from "./reviewLayout.module.css";

export const metadata: Metadata = { title: "Reviews" };

const toPendingView = (
  {
    proof,
    taskTitle,
    taskDescription,
    ownTask,
    categoryId,
    taskPoints,
    categoryName,
    userDisplayName,
    photos,
    requestedReviewers,
  }: ProofWithContext,
  user: User,
): PendingProofView => ({
  proofId: proof.id,
  taskTitle,
  taskDescription,
  ownTask,
  categoryId,
  categoryName,
  points: taskPoints,
  userDisplayName,
  submittedAt: proof.submittedAt.toISOString(),
  textAnswer: proof.textAnswer,
  textMarkdown: proof.textMarkdown,
  photoUrls: photos.map((item) => `/api/photos/${proof.id}/${item.id}`),
  requestedReviewers,
  requestedFromMe: requestedReviewers.some((reviewer) => reviewer.id === user.id),
});

const toReportedView = ({
  proof,
  taskTitle,
  taskPoints,
  categoryName,
  userDisplayName,
  photos,
  openReports,
}: ProofWithContext): ReportedProofView => ({
  proofId: proof.id,
  taskTitle,
  categoryName,
  points: taskPoints,
  userDisplayName,
  textAnswer: proof.textAnswer,
  textMarkdown: proof.textMarkdown,
  photoUrls: photos.map((item) => `/api/photos/${proof.id}/${item.id}`),
  hidden: proof.hiddenAt !== null,
  reports: openReports.map((report) => ({
    reporterId: report.reporter.id,
    reporterName: report.reporter.displayName,
    reason: report.reason,
    createdAt: report.createdAt.toISOString(),
  })),
});

const HISTORY_LIMIT = 25;

const ReviewPage: FC<PageProps<"/admin/review">> = async ({ searchParams }) => {
  const user = await requireUser(userCanReviewProofs);
  const { filters, view } = readReviewQuery(await searchParams);
  const [pending, history, reported, categories] = await Promise.all([
    proofService.listPendingProofs(user, filters),
    proofService.listReviewedProofs(user, HISTORY_LIMIT, filters),
    proofService.listReportedProofs(user, filters),
    categoryService.listCategories(user),
  ]);
  const views = pending.map((entry) => toPendingView(entry, user));
  const requested = views.filter((view) => view.requestedFromMe);
  const activeView = view ?? (requested.length > 0 ? "requested" : "all");
  const showReported = activeView === "reported";
  const showAll = activeView === "all";
  const filterCount = Object.values(filters).filter((value) => value !== undefined).length;
  const hasFilters = filterCount > 0;
  const emptyQueueTitle = showAll ? "Nothing to review" : "No review requests";
  const emptyQueueDescription = showAll
    ? "New proofs will appear here as members submit them."
    : "When a member asks you to review a proof, it shows up here.";
  const filteredDescription = "Try changing the filters or use Reset to show all results.";
  const reportedViews = reported.map(toReportedView);
  const shown = showAll ? views : requested;
  const historyGroups = (["approved", "rejected"] as const)
    .map((status) => ({
      status,
      title: status === "approved" ? "Approved" : "Rejected",
      entries: history.filter((entry) => entry.proof.status === status),
    }))
    .filter((group) => group.entries.length > 0);

  return (
    <Page
      title="Reviews"
      description="Points are awarded only once a proof is approved."
      className="lg:h-[calc(100dvh-var(--nav-h)-5rem)]"
      actions={
        <ReviewFilterPopover activeCount={filterCount}>
          <ReviewFilters categories={categories} filters={filters} view={activeView} />
        </ReviewFilterPopover>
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
          <nav
            aria-label="Review queue"
            className="flex [scrollbar-width:none] gap-1 overflow-x-auto shadow-[inset_0_-1px_0_var(--color-border)] lg:mx-3"
          >
            <QueueTab
              href={reviewHref(filters, "requested")}
              active={!showAll && !showReported}
              count={requested.length}
            >
              Requested
            </QueueTab>
            <QueueTab href={reviewHref(filters, "all")} active={showAll} count={views.length}>
              Pending
            </QueueTab>
            <QueueTab
              href={reviewHref(filters, "reported")}
              active={showReported}
              count={reportedViews.length}
            >
              Reported
            </QueueTab>
          </nav>

          {showReported ? (
            <div tabIndex={0} role="region" aria-label="Reported posts" className={scrollArea}>
              {reportedViews.length === 0 && (
                <EmptyState
                  title={hasFilters ? "No matching reported posts" : "No reported posts"}
                  description={
                    hasFilters
                      ? filteredDescription
                      : "When someone reports a post on the feed, it shows up here."
                  }
                />
              )}
              <ul className="flex list-none flex-col gap-3 p-0">
                {reportedViews.map((item) => (
                  <li key={item.proofId}>
                    <ReportedCard proof={item} />
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <div
              tabIndex={0}
              role="region"
              aria-labelledby="pending-heading"
              className={scrollArea}
            >
              {shown.length === 0 && (
                <EmptyState
                  title={hasFilters ? "No matching proofs" : emptyQueueTitle}
                  description={hasFilters ? filteredDescription : emptyQueueDescription}
                />
              )}
              <ul className="flex list-none flex-col gap-3 p-0">
                {shown.map((item) => (
                  <li key={item.proofId}>
                    <ReviewCard proof={item} categories={categories} />
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        <section aria-labelledby="history-heading" className="flex flex-col gap-3 lg:min-h-0">
          <h2
            id="history-heading"
            className="flex min-h-11 items-center justify-between gap-2 border-b border-border text-lg font-bold lg:mx-3"
          >
            Recently reviewed
            {history.length >= HISTORY_LIMIT && (
              <span className="text-xs font-normal text-muted-foreground">
                Last {HISTORY_LIMIT}
              </span>
            )}
          </h2>
          <div tabIndex={0} role="region" aria-labelledby="history-heading" className={scrollArea}>
            {history.length === 0 && (
              <EmptyState
                title={hasFilters ? "No matching reviewed proofs" : "No reviewed proofs"}
                description={hasFilters ? filteredDescription : "No proofs have been reviewed yet."}
              />
            )}
            <Accordion
              key={reviewHref(filters)}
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
                    <span className="min-w-0 truncate text-base">
                      {group.title}{" "}
                      <span className="text-sm font-medium text-muted-foreground tabular-nums">
                        · {group.entries.length}
                      </span>
                    </span>
                  }
                >
                  <ul className="list-none px-2 py-1">
                    {group.entries.map((entry) => (
                      <li
                        key={entry.proof.id}
                        className="border-b border-border/70 last:border-b-0"
                      >
                        <HistoryRow entry={entry} />
                      </li>
                    ))}
                  </ul>
                </GroupAccordionItem>
              ))}
            </Accordion>
          </div>
        </section>
      </div>
    </Page>
  );
};

const scrollArea =
  "flex [scrollbar-width:none] flex-col gap-3 rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:[mask-image:linear-gradient(to_bottom,black_calc(100%-2rem),transparent)] lg:px-3 lg:pt-1 lg:pb-8";

interface QueueTabProps {
  href: string;
  active: boolean;
  count: number;
  children: string;
}

const QueueTab: FC<QueueTabProps> = ({ href, active, count, children }) => (
  <Link
    href={href}
    scroll={false}
    aria-current={active ? "page" : undefined}
    className={cn(
      "inline-flex min-h-11 shrink-0 items-center gap-2 border-b-2 px-3 text-sm font-bold whitespace-nowrap",
      active
        ? "border-primary text-foreground"
        : "border-transparent text-muted-foreground hover:text-foreground",
    )}
  >
    {children}
    <span
      className={cn(
        "rounded-full px-2 text-xs font-bold tabular-nums",
        active ? "bg-primary/20 text-foreground" : "bg-muted text-muted-foreground",
      )}
    >
      {count}
    </span>
  </Link>
);

export default ReviewPage;
