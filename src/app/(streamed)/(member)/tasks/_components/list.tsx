"use client";

import { Check, Clock, Lock } from "lucide-react";
import Link from "next/link";
import type { FC } from "react";
import type { TaskPolicy } from "~/domain/task";
import { useQueryParam } from "~/lib/queryParam";
import { matchesQuery, parseQuery } from "~/lib/searchQuery";
import { browseTaskFilters, searchableTask, taskOrder } from "~/lib/taskFilters";
import { canStillDo, describeTaskPolicy, type TaskAvailability } from "~/lib/taskLabels";
import { GroupAccordionItem, GroupTitle } from "~/components/ui/accordion";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { EmptyState } from "~/components/ui/feedback";
import { FilterBar } from "~/components/ui/filterBar";
import { TaskGroups } from "~/components/task/groups";
import { PinButton } from "~/components/task/pinButton";
import { PinnedTasks } from "./pinnedTasks";
import { TaskRow } from "~/components/task/row";
import { countOf } from "~/lib/utils";

export interface BrowsableTask {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly categoryId: string;
  readonly categoryName: string;
  readonly points: number;
  readonly policy: TaskPolicy;
  readonly photoRequired: boolean;
  readonly textRequired: boolean;
  readonly availability: TaskAvailability;
  readonly cooldownUntil: string | null;
  readonly pinned: boolean;
  readonly repeatable: boolean;
  readonly plan: {
    readonly times: number;
    readonly points: number;
    readonly wait: string | null;
  };
}

const rank: Record<TaskAvailability, number> = {
  open: 0,
  pending: 1,
  cooldown: 2,
  taken: 2,
  done: 3,
};

const status: Record<TaskAvailability, string> = {
  open: "open",
  pending: "waiting",
  cooldown: "later",
  taken: "taken",
  done: "done",
};

export const TaskList: FC<{ readonly tasks: ReadonlyArray<BrowsableTask> }> = ({ tasks }) => {
  const [query, setQuery] = useQueryParam("q");
  const filters = browseTaskFilters(tasks.map(({ categoryName }) => categoryName));
  const parsed = parseQuery(query, filters);

  const shown = tasks.filter((task) =>
    matchesQuery(
      parsed,
      searchableTask(task, [status[task.availability], ...(task.pinned ? ["pinned"] : [])]),
    ),
  );

  const groups = Map.groupBy(shown, (task) => task.categoryId);
  const order = taskOrder(query, filters);

  if (tasks.length === 0) {
    return (
      <EmptyState title="No open tasks" description="Check back once an admin has added some.">
        <Button asChild variant="outline">
          <Link href="/proofs">See my proofs</Link>
        </Button>
      </EmptyState>
    );
  }

  const pinned = tasks.filter((task) => task.pinned && canStillDo(task.availability));

  return (
    <>
      <FilterBar
        label="Search tasks"
        query={query}
        filters={filters}
        onQueryChange={setQuery}
        count={countOf(shown.length, "task")}
      >
        <PinnedTasks tasks={pinned} />
      </FilterBar>

      <TaskGroups
        groupIds={[...groups.keys()]}
        query={query}
        onClear={() => {
          setQuery("");
        }}
      >
        {[...groups].map(([categoryId, group]) => (
          <GroupAccordionItem
            key={categoryId}
            value={categoryId}
            title={<GroupTitle name={group[0]?.categoryName ?? ""} count={group.length} />}
          >
            <ul className="list-none px-2 py-1">
              {group
                .toSorted(order ?? ((a, b) => rank[a.availability] - rank[b.availability]))
                .map((task) => (
                  <li key={task.id} className="border-b border-border/70 py-1 last:border-b-0">
                    <BrowsableTaskRow task={task} />
                  </li>
                ))}
            </ul>
          </GroupAccordionItem>
        ))}
      </TaskGroups>
    </>
  );
};

const BrowsableTaskRow: FC<{ readonly task: BrowsableTask }> = ({ task }) => (
  <TaskRow
    href={`/tasks/${task.id}`}
    title={task.title}
    policy={describeTaskPolicy(task.policy)}
    points={task.points}
    photoRequired={task.photoRequired}
    textRequired={task.textRequired}
    muted={task.availability !== "open"}
    status={<AvailabilityBadge task={task} />}
    leading={
      canStillDo(task.availability) ? (
        <PinButton taskId={task.id} title={task.title} pinned={task.pinned} />
      ) : (
        <span className="size-11 shrink-0" />
      )
    }
  />
);

const AvailabilityBadge: FC<{ readonly task: BrowsableTask }> = ({ task }) => {
  switch (task.availability) {
    case "pending":
      return (
        <Badge variant="pending">
          <Clock className="size-3.5" aria-hidden />
          Awaiting review
        </Badge>
      );
    case "done":
      return (
        <Badge variant="approved">
          <Check className="size-3.5" aria-hidden />
          Done
        </Badge>
      );
    case "taken":
      return (
        <Badge>
          <Lock className="size-3.5" aria-hidden />
          Taken
        </Badge>
      );
    case "cooldown":
      return (
        <Badge>
          <Clock className="size-3.5" aria-hidden />
          Again on {task.cooldownUntil}
        </Badge>
      );
    case "open":
      return null;
  }
};
