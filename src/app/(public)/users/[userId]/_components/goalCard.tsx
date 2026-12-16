import Link from "next/link";
import type { FC } from "react";
import { pointsConfig } from "~/config/points";
import type { ProofWithContext } from "~/core/ports/proof";
import { Button } from "~/components/ui/button";
import { Card, CardContent, CardTitle } from "~/components/ui/card";

interface Props {
  readonly points: number;
  readonly proofs: ReadonlyArray<ProofWithContext> | undefined;
}

export const GoalCard: FC<Props> = ({ points, proofs }) => {
  const { goal } = pointsConfig;
  const onPath = proofs !== undefined;
  const waiting = (proofs ?? []).filter(({ proof }) => proof.status === "pending");
  const waitingPoints = waiting.reduce((sum, entry) => sum + entry.taskPoints, 0);

  return (
    <Card>
      <CardContent className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between gap-2">
          <CardTitle>{onPath ? "Your path to member" : "Goal"}</CardTitle>
          <span className="font-mono text-sm tabular-nums">
            {points} / {goal}
          </span>
        </div>
        <progress
          className="sr-only"
          aria-label={`Points toward the ${String(goal)}-point goal`}
          max={goal}
          value={Math.min(points, goal)}
        />
        <div aria-hidden="true" className="flex h-3 overflow-hidden rounded-full bg-muted">
          <div className="h-full bg-primary" style={{ width: goalShare(points) }} />
          {waitingPoints > 0 && (
            <div
              className="h-full bg-primary/35"
              style={{ width: goalShare(Math.min(waitingPoints, goal - points)) }}
            />
          )}
        </div>
        <p className="text-sm text-muted-foreground">
          {points >= goal ? "Goal reached." : `${String(goal - points)} points to go.`}
          {waiting.length > 0 && ` ${describeWaiting(waiting, waitingPoints)}`}
        </p>
        {onPath && (
          <Button asChild size="sm" className="self-start">
            <Link href="/tasks">Find a task</Link>
          </Button>
        )}
      </CardContent>
    </Card>
  );
};

function describeWaiting(waiting: ReadonlyArray<ProofWithContext>, points: number): string {
  const reviewers = new Set(
    waiting.flatMap((entry) => entry.requestedReviewers.map(({ displayName }) => displayName)),
  );

  const proofs = waiting.length === 1 ? "1 proof is" : `${String(waiting.length)} proofs are`;
  const asked = reviewers.size > 0 ? `, with ${[...reviewers].join(", ")}` : "";

  return `${proofs} waiting for review, worth ${String(points)} points${asked}.`;
}

function goalShare(value: number): string {
  return `${String(Math.max(0, Math.min(100, (value / pointsConfig.goal) * 100)))}%`;
}
