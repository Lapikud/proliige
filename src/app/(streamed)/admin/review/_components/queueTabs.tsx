import Link from "next/link";
import type { FC } from "react";
import { reviewHref, type ReviewView } from "~/lib/reviewFilters";
import { cn } from "~/lib/utils";

interface Props {
  readonly query: string;
  readonly active: NonNullable<ReviewView>;
  readonly counts: Record<NonNullable<ReviewView>, number>;
}

const tabs = [
  {
    view: "requested",
    label: "Requested",
  },
  {
    view: "all",
    label: "Pending",
  },
  {
    view: "reported",
    label: "Reported",
  },
] as const;

export const QueueTabs: FC<Props> = ({ query, active, counts }) => (
  <nav
    aria-label="Review queue"
    className="flex scrollbar-none gap-1 overflow-x-auto shadow-[inset_0_-1px_0_var(--color-border)] lg:mx-3"
  >
    {tabs.map(({ view, label }) => (
      <QueueTab
        key={view}
        href={reviewHref(query, view)}
        active={view === active}
        count={counts[view]}
      >
        {label}
      </QueueTab>
    ))}
  </nav>
);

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
