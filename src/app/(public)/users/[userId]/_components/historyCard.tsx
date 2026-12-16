import Link from "next/link";
import type { FC } from "react";
import { encodeFeedCursor, type FeedPage } from "~/domain/feed";
import { Button } from "~/components/ui/button";
import { Card, CardContent, CardTitle } from "~/components/ui/card";
import { CompletedTasks } from "./completedTasks";

interface Props {
  readonly userId: string;
  readonly completed: FeedPage;
  readonly paged: boolean;
}

export const HistoryCard: FC<Props> = ({ userId, completed, paged }) => (
  <Card>
    <CardContent className="flex flex-col gap-2">
      <CardTitle>History</CardTitle>
      <CompletedTasks entries={completed.entries} />
      {(paged || completed.nextCursor) && (
        <nav aria-label="History pages" className="flex justify-between gap-2">
          {paged && (
            <Button asChild size="sm" variant="ghost">
              <Link href={`/users/${userId}`} scroll={false}>
                Newest
              </Link>
            </Button>
          )}
          {completed.nextCursor && (
            <Button asChild size="sm" variant="ghost" className="ml-auto">
              <Link
                href={`/users/${userId}?before=${encodeFeedCursor(completed.nextCursor)}`}
                scroll={false}
              >
                Older
              </Link>
            </Button>
          )}
        </nav>
      )}
    </CardContent>
  </Card>
);
