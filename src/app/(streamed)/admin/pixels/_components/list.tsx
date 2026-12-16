"use client";

import Link from "next/link";
import type { FC } from "react";
import type { PixelOverview } from "~/domain/user";
import { useQueryParam } from "~/lib/queryParam";
import { type Filter, matchesQuery, parseQuery, selectedValue } from "~/lib/searchQuery";
import { pointsFilter } from "~/lib/taskFilters";
import { formatDate, countOf } from "~/lib/utils";
import { UserAvatar } from "~/components/ui/avatar";
import { Badge } from "~/components/ui/badge";
import { Card } from "~/components/ui/card";
import { EmptyState } from "~/components/ui/feedback";
import { FilterBar, FilterResults } from "~/components/ui/filterBar";

const sortFilter: Filter = {
  key: "sort",
  label: "Sort",
  options: [
    {
      value: "most-points",
      label: "Most points",
    },
    {
      value: "most-approved",
      label: "Most approved proofs",
    },
    {
      value: "name",
      label: "Name",
    },
    {
      value: "last-updated",
      label: "Last updated",
    },
  ],
};

const filters: ReadonlyArray<Filter> = [
  {
    key: "is",
    label: "Status",
    options: [
      {
        value: "waiting",
        label: "Waiting for review",
      },
      {
        value: "ranked",
        label: "On the leaderboard",
      },
      {
        value: "excluded",
        label: "Excluded",
      },
    ],
  },
  sortFilter,
  pointsFilter,
];

function pixelOrder(query: string) {
  switch (selectedValue(query, sortFilter, filters)) {
    case "most-points":
      return (a: PixelOverview, b: PixelOverview) => b.totalPoints - a.totalPoints;
    case "most-approved":
      return (a: PixelOverview, b: PixelOverview) => b.approvedProofs - a.approvedProofs;
    case "name":
      return (a: PixelOverview, b: PixelOverview) => a.displayName.localeCompare(b.displayName);
    case "last-updated":
      return (a: PixelOverview, b: PixelOverview) =>
        (b.lastUpdatedAt?.getTime() ?? 0) - (a.lastUpdatedAt?.getTime() ?? 0);
    case undefined:
    default:
      return undefined;
  }
}

export const PixelList: FC<{ pixels: ReadonlyArray<PixelOverview> }> = ({ pixels }) => {
  const [query, setQuery] = useQueryParam("q");
  const parsed = parseQuery(query, filters);

  const shown = pixels.filter((pixel) =>
    matchesQuery(parsed, {
      text: [pixel.displayName],
      values: {
        is: [
          pixel.excluded ? "excluded" : "ranked",
          ...(pixel.pendingProofs > 0 ? ["waiting"] : []),
        ],
        points: pixel.totalPoints,
      },
    }),
  );

  const order = pixelOrder(query);
  const rows = order ? shown.toSorted(order) : shown;

  if (pixels.length === 0) {
    return (
      <EmptyState
        title="No pixels yet"
        description="Pixels show up here after they sign in for the first time."
      />
    );
  }

  return (
    <>
      <FilterBar
        label="Search pixels"
        query={query}
        filters={filters}
        onQueryChange={setQuery}
        count={countOf(shown.length, "pixel")}
      />
      <FilterResults query={query}>
        {shown.length === 0 ? (
          <EmptyState
            title="No matching pixels"
            description="Try another name, or clear the search."
          />
        ) : (
          <Card>
            <table className="w-full table-fixed text-left text-sm">
              <thead className="border-b border-border text-xs text-muted-foreground">
                <tr>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Pixel
                  </th>
                  <th scope="col" className="w-[35%] px-4 py-3 font-semibold max-sm:hidden">
                    Last task
                  </th>
                  <th scope="col" className="w-36 px-4 py-3 font-semibold max-sm:hidden">
                    Last updated
                  </th>
                  <th scope="col" className="w-28 px-4 py-3 text-right font-semibold">
                    Points
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((pixel) => (
                  <PixelRow key={pixel.id} pixel={pixel} />
                ))}
              </tbody>
            </table>
          </Card>
        )}
      </FilterResults>
    </>
  );
};

const PixelRow: FC<{ pixel: PixelOverview }> = ({ pixel }) => {
  const updated = pixel.lastUpdatedAt ? formatDate(pixel.lastUpdatedAt) : "Never";

  return (
    <tr className="relative border-b border-border/70 last:border-b-0">
      <td className="px-4 py-3">
        <div className="flex items-center gap-3">
          <UserAvatar name={pixel.displayName} className="size-9 shrink-0 text-xs" />
          <div className="flex min-w-0 flex-col gap-0.5">
            <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <Link
                href={`/users/${pixel.id}`}
                className="open-row min-w-0 font-bold wrap-break-word after:inset-0 after:rounded-none focus-visible:after:-outline-offset-2"
              >
                {pixel.displayName}
              </Link>
              {pixel.excluded && <Badge>Excluded</Badge>}
              {pixel.pendingProofs > 0 && (
                <Badge variant="pending">{pixel.pendingProofs} waiting for review</Badge>
              )}
            </span>
            {pixel.lastAward && (
              <span className="flex flex-col text-xs text-muted-foreground sm:hidden">
                <span className="line-clamp-1 wrap-break-word">{pixel.lastAward}</span>
                {updated}
              </span>
            )}
          </div>
        </div>
      </td>
      <td className="px-4 py-3 max-sm:hidden">
        <span className="line-clamp-2 wrap-break-word">{pixel.lastAward ?? "None yet"}</span>
      </td>
      <td className="px-4 py-3 whitespace-nowrap text-muted-foreground tabular-nums max-sm:hidden">
        {updated}
      </td>
      <td className="px-4 py-3 text-right">
        <Badge variant="points" className="tabular-nums">
          {pixel.totalPoints} pts
        </Badge>
      </td>
    </tr>
  );
};
