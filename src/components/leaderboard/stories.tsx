import Link from "next/link";
import type { FC } from "react";
import type { LeaderboardRow } from "~/domain/points";
import { cn } from "~/lib/utils";
import { type LeaderboardPeriod, PeriodToggle } from "./periodToggle";
import { UserAvatar } from "../ui/avatar";

interface Props {
  rows: ReadonlyArray<LeaderboardRow>;
  currentUserId: string | null;
  leaderId: string | null;
  period: LeaderboardPeriod;
  keep?: Record<string, string>;
}

export const LeaderboardStories: FC<Props> = ({ rows, currentUserId, leaderId, period, keep }) => (
  <section aria-label="Leaderboard" className="flex flex-col gap-1">
    <div className="flex min-h-11 items-center justify-between gap-2">
      <h2 className="text-sm font-bold">Leaderboard</h2>
      <PeriodToggle current={period} {...(keep ? { keep } : {})} />
    </div>
    {rows.length === 0 ? (
      <p className="text-sm text-muted-foreground">
        {period === "month" ? "No points yet this month." : "No points yet."}
      </p>
    ) : (
      <ol className="flex [scrollbar-width:none] list-none gap-2 overflow-x-auto [mask-image:linear-gradient(to_right,black_calc(100%-1.5rem),transparent)] p-0 pt-3 pr-6 pb-1 pl-1">
        {rows.map((row, index) => {
          const mine = row.user.id === currentUserId;

          return (
            <li key={row.user.id} className="shrink-0">
              <Link
                href={`/users/${row.user.id}`}
                aria-label={`${row.user.displayName}${mine ? " (you)" : ""}, rank ${String(index + 1)}, ${String(row.totalPoints)} points`}
                className={cn(
                  "flex min-h-16 w-16 flex-col items-center gap-1 rounded-xl py-1 text-foreground",
                  mine && "bg-brand-soft",
                )}
              >
                <span
                  className={cn(
                    "relative inline-flex size-12 rounded-full p-[3px]",
                    ringColor(index + 1),
                  )}
                >
                  <UserAvatar
                    name={row.user.displayName}
                    className="size-full bg-card text-sm text-foreground ring-2 ring-card"
                    crowned={row.user.id === leaderId}
                  />
                  <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 rounded-md bg-foreground px-1.5 font-mono text-xs text-primary">
                    #{index + 1}
                  </span>
                </span>
                <span className="max-w-full truncate text-xs font-bold">
                  {mine ? "You" : row.user.displayName.split(" ")[0]}
                </span>
                <span className="font-mono text-[11px] leading-none text-muted-foreground tabular-nums">
                  {row.totalPoints}
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
    )}
  </section>
);

function ringColor(rank: number): string {
  if (rank === 1) {
    return "bg-primary";
  }
  if (rank === 2) {
    return "bg-silver";
  }
  if (rank === 3) {
    return "bg-bronze";
  }

  return "bg-border";
}
