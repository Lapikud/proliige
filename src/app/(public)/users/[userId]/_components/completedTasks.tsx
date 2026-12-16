import type { FC } from "react";
import type { FeedEntry } from "~/domain/feed";
import { OpenPost } from "./openPost";
import { Badge } from "~/components/ui/badge";
import { UserText } from "~/components/ui/markdown";
import { Time } from "~/components/ui/time";

export const CompletedTasks: FC<{ entries: ReadonlyArray<FeedEntry> }> = ({ entries }) => {
  if (entries.length === 0) {
    return <p className="text-sm text-muted-foreground">No approved tasks or recognitions yet.</p>;
  }

  return (
    <ul className="flex list-none flex-col p-0">
      {entries.map((entry) => (
        <CompletedTask key={`${entry.kind}-${entry.proofId}`} entry={entry} />
      ))}
    </ul>
  );
};

const CompletedTask: FC<{ entry: FeedEntry }> = ({ entry }) => (
  <li className="relative flex items-center gap-3 border-t border-border py-3 first:border-t-0">
    <div className="flex min-w-0 flex-1 flex-col">
      <OpenPost
        postId={entry.proofId}
        className="open-row text-left text-sm font-bold after:-inset-x-2 after:inset-y-0"
      >
        <span className="line-clamp-2 wrap-break-word">{titleOf(entry)}</span>
      </OpenPost>
      <span className="text-xs text-muted-foreground">
        {describeSource(entry)}
        {" · "}
        <Time value={entry.approvedAt} format="date" />
        {entry.offFeed !== null && " · not on the feed"}
      </span>
      {entry.kind === "recognition" && (
        <UserText
          text={entry.recognitionDescription ?? ""}
          markdown={entry.textMarkdown}
          className="mt-1 line-clamp-2 text-sm text-muted-foreground [&_a]:relative [&_a]:z-10"
        />
      )}
    </div>
    {entry.pointsReversed && <Badge variant="neutral">Points reversed</Badge>}
    {!entry.pointsReversed && entry.points > 0 && (
      <Badge variant="points" className="tabular-nums">
        +{entry.points}
      </Badge>
    )}
  </li>
);

function titleOf(entry: FeedEntry): string {
  if (entry.kind === "recognition") {
    return "Contribution recognized";
  }

  return entry.taskRemoved ? `${entry.taskTitle} · Removed` : entry.taskTitle;
}

const describeSource = (entry: FeedEntry) =>
  entry.kind === "recognition"
    ? `Recognized by ${entry.reviewer?.displayName ?? "a reviewer"}`
    : entry.categoryName;
