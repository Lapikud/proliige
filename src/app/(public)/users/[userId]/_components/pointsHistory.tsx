"use client";

import { useRouter } from "next/navigation";
import { type FC, useState } from "react";
import type { ProofWithContext } from "~/core/ports/proof";
import type { RecognitionBadge } from "~/core/ports/recognition";
import type { PointsAward } from "~/domain/points";
import type { PublicUserView } from "~/domain/user";
import { formatDate } from "~/lib/utils";
import { RecognizeButton } from "~/components/admin/recognizeButton";
import { RecognitionMenu } from "~/components/feed/recognitionMenu";
import { UnapproveButton } from "~/components/feed/unapproveButton";
import { ProofAudit } from "~/components/review/proofAudit";
import { RecognitionAudit } from "./recognitionAudit";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Card, CardContent, CardTitle } from "~/components/ui/card";
import { UserText } from "~/components/ui/markdown";
import { Time } from "~/components/ui/time";

const INITIAL_ROWS = 10;

interface Props {
  user: PublicUserView;
  awards: ReadonlyArray<PointsAward>;
  proofs: ReadonlyArray<ProofWithContext>;
  badges: ReadonlyArray<RecognitionBadge>;
  canRecognize: boolean;
}

export const PointsHistory: FC<Props> = ({ user, awards, proofs, badges, canRecognize }) => {
  const [showAll, setShowAll] = useState(false);

  const total = awards.reduce(
    (sum, { points, reversedAt }) => (reversedAt === null ? sum + points : sum),
    0,
  );

  const shown = showAll ? awards : awards.slice(0, INITIAL_ROWS);

  return (
    <Card>
      <CardContent className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle>
            Points given{" "}
            <span className="text-sm font-medium text-muted-foreground tabular-nums">
              · {total} in total
            </span>
          </CardTitle>
          {canRecognize && <RecognizeButton recipient={user} badges={badges} size="sm" />}
        </div>
        {awards.length === 0 ? (
          <p className="text-sm text-muted-foreground">No points given yet.</p>
        ) : (
          <ul className="flex list-none flex-col p-0">
            {shown.map((award) => (
              <li
                key={award.id}
                className="relative flex items-center gap-3 border-t border-border py-2 first:border-t-0"
              >
                <AwardRow
                  award={award}
                  proof={proofs.find(
                    ({ proof }) => award.kind === "proof" && proof.id === award.proofId,
                  )}
                  user={user}
                  badges={badges}
                />
              </li>
            ))}
          </ul>
        )}
        {shown.length < awards.length && (
          <Button
            variant="ghost"
            size="sm"
            className="self-start"
            onClick={() => {
              setShowAll(true);
            }}
          >
            Show all {awards.length}
          </Button>
        )}
      </CardContent>
    </Card>
  );
};

interface AwardRowProps {
  award: PointsAward;
  proof: ProofWithContext | undefined;
  user: PublicUserView;
  badges: ReadonlyArray<RecognitionBadge>;
}

const AwardRow: FC<AwardRowProps> = ({ award, proof, user, badges }) => {
  const [open, setOpen] = useState(false);
  const reversed = award.reversedAt !== null;
  const title = award.kind === "proof" ? award.taskTitle : "Contribution recognized";

  return (
    <>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <button
          type="button"
          aria-haspopup="dialog"
          onClick={() => {
            setOpen(true);
          }}
          className="open-row text-left text-sm font-bold wrap-break-word after:-inset-x-2 after:inset-y-0"
        >
          {title}
        </button>
        {award.kind === "recognition" && (
          <UserText
            text={award.description}
            markdown={award.descriptionMarkdown}
            className="line-clamp-2 text-sm text-muted-foreground [&_a]:relative [&_a]:z-10"
          />
        )}
        <AwardDates award={award} />
      </div>
      <div className="flex shrink-0 items-center gap-1">
        {reversed ? (
          <Badge className="shrink-0 tabular-nums line-through">
            <span className="sr-only">Reversed: </span>+{award.points}
          </Badge>
        ) : (
          <Badge variant="points" className="shrink-0 tabular-nums">
            +{award.points}
          </Badge>
        )}
        <div className="relative z-10 -mr-2 size-11 empty:pointer-events-none">
          {!reversed && <AwardActions award={award} user={user} badges={badges} />}
        </div>
      </div>
      {award.kind === "recognition" && (
        <RecognitionAudit
          award={award}
          recipientName={user.displayName}
          open={open}
          onOpenChange={setOpen}
        />
      )}
      {proof && <ProofAudit entry={proof} open={open} onOpenChange={setOpen} />}
    </>
  );
};

const AwardDates: FC<{ award: PointsAward }> = ({ award }) => (
  <span className="text-xs text-muted-foreground">
    <Time value={award.awardedAt} format="date" />
    {award.awardedByName && ` · by ${award.awardedByName}`}
    {award.offFeed && award.reversedAt === null && " · not on the feed"}
    {award.reversedAt && ` · reversed ${formatDate(award.reversedAt)}`}
  </span>
);

type AwardActionsProps = Pick<AwardRowProps, "award" | "user" | "badges">;

const AwardActions: FC<AwardActionsProps> = ({ award, user, badges }) => {
  const router = useRouter();

  const refresh = () => {
    router.refresh();
  };

  if (award.kind === "proof") {
    return (
      <UnapproveButton
        proofId={award.proofId}
        taskTitle={award.taskTitle}
        points={award.points}
        label={`Unapprove ${award.taskTitle}`}
        className="shrink-0"
        onDone={refresh}
      />
    );
  }

  return (
    <RecognitionMenu
      editing={{
        id: award.recognitionId,
        recipientName: user.displayName,
        description: award.description,
        descriptionMarkdown: award.descriptionMarkdown,
        points: award.points,
        badgeLabels: award.badgeLabels,
        links: award.links,
      }}
      badges={badges}
      hidden={award.offFeed}
      onHiddenChange={refresh}
      onSaved={refresh}
      onTakenBack={refresh}
    />
  );
};
