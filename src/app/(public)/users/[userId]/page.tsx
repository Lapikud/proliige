import type { Metadata } from "next";
import { ExternalLink } from "lucide-react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { cache, type FC, type ReactNode } from "react";
import { z } from "zod";
import { SignOutButton } from "~/components/auth/signOutButton";
import { EarnedBadges } from "~/components/badges/earnedBadges";
import { DesktopNotifications } from "~/components/notifications/desktop";
import { CompletedTasks } from "~/components/profile/completedTasks";
import { ExclusionControl } from "~/components/profile/exclusionControl";
import { type PointsBar, PointsChart } from "~/components/profile/pointsChart";
import { UserPicker } from "~/components/profile/userPicker";
import { UserAvatar } from "~/components/ui/avatar";
import { Button } from "~/components/ui/button";
import { Card, CardContent, CardTitle } from "~/components/ui/card";
import { Page } from "~/components/ui/page";
import { pointsConfig } from "~/config/points";
import { env } from "~/env.config";
import type { LeaderboardRow } from "~/domain/points";
import { userCanSubmitProof } from "~/domain/rules";
import {
  feedService,
  leaderboardService,
  proofService,
  recognitionService,
  userService,
} from "~/infra";
import { getUser } from "~/lib/user";
import { formatDate } from "~/lib/utils";

const CHART_SIZE = 8;

const findProfile = cache(async (userId: string) => {
  const viewer = await getUser();
  if (!z.uuid().safeParse(userId).success) {
    const profile =
      viewer === null
        ? null
        : await userService.findProfileByUid(viewer, userId.toLowerCase(), {
            includeExcluded: true,
          });
    if (profile !== null) {
      redirect(`/users/${profile.id}`);
    }

    return null;
  }

  return userService.findProfile(viewer, userId, { includeExcluded: true });
});

export async function generateMetadata({
  params,
}: PageProps<"/users/[userId]">): Promise<Metadata> {
  const profile = await findProfile((await params).userId);

  return { title: profile?.displayName ?? "User" };
}

const UserPage: FC<PageProps<"/users/[userId]">> = async ({ params }) => {
  const { userId } = await params;
  const profile = await findProfile(userId);
  if (profile === null) {
    notFound();
  }

  const viewer = await getUser();
  const [ranking, completed, badges] = await Promise.all([
    leaderboardService.listLeaderboard(viewer, { limit: 1000 }),
    feedService.listFeed(viewer, {
      cursor: null,
      authorId: userId,
      includeExcludedAuthor: true,
    }),
    recognitionService.listEarnedBadges(viewer, userId),
  ]);
  const rank = ranking.findIndex((row) => row.user.id === userId) + 1;
  const standing = ranking[rank - 1];
  const isOwnProfile = viewer?.id === profile.id;
  const onPath = isOwnProfile && userCanSubmitProof(viewer);
  const showsPoints = !profile.excluded && !(isOwnProfile && !userCanSubmitProof(viewer));
  const waiting = onPath
    ? (await proofService.listMyProofs(viewer)).filter((entry) => entry.proof.status === "pending")
    : [];
  const waitingPoints = waiting.reduce((sum, entry) => sum + entry.taskPoints, 0);
  const waitingReviewers = [
    ...new Set(
      waiting.flatMap((entry) => entry.requestedReviewers.map((reviewer) => reviewer.displayName)),
    ),
  ];
  const crowned = rank === 1 && (standing?.totalPoints ?? 0) > 0;
  const points = standing?.totalPoints ?? 0;
  const ipaUrl = new URL(`https://${env.FREEIPA_SERVER}`);
  const people = ranking.map((row) => row.user);
  const profileCanAppearInPicker = !profile.excluded;
  if (rank === 0 && profileCanAppearInPicker) {
    people.push({
      id: profile.id,
      displayName: profile.displayName,
    });
  }

  return (
    <Page
      title={profile.displayName}
      description={
        profile.excluded
          ? "Not on the public leaderboard"
          : `Points as of ${formatDate(new Date())}`
      }
      actions={
        <div className="flex items-center gap-2">
          {viewer?.roles.includes("admin") && (
            <ExclusionControl userId={profile.id} excluded={profile.excluded} />
          )}
          <UserAvatar
            name={profile.displayName}
            className="size-14 text-lg ring-2 ring-border"
            crowned={crowned}
          />
        </div>
      }
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="flex flex-col gap-6 lg:col-span-7">
          {badges.length > 0 && (
            <Card>
              <CardContent className="flex flex-col gap-3">
                <CardTitle>Badges</CardTitle>
                <EarnedBadges badges={badges} />
              </CardContent>
            </Card>
          )}
          {showsPoints && (
            <dl className="grid grid-cols-3 gap-3">
              <Stat label="Rank" highlight>
                {rank > 0 ? `#${String(rank)}` : "-"}
                <span className="text-xs font-normal"> of {ranking.length}</span>
              </Stat>
              <Stat label="Points">{points}</Stat>
              <Stat label="Approved proofs">{standing?.approvedProofs ?? 0}</Stat>
            </dl>
          )}

          {showsPoints && (
            <Card>
              <CardContent className="flex flex-col gap-3">
                <div className="flex items-baseline justify-between gap-2">
                  <CardTitle>{onPath ? "Your path to member" : "Goal"}</CardTitle>
                  <span className="font-mono text-sm tabular-nums">
                    {points} / {pointsConfig.goal}
                  </span>
                </div>
                <div
                  role="progressbar"
                  aria-label={`Points toward the ${String(pointsConfig.goal)}-point goal`}
                  aria-valuemin={0}
                  aria-valuemax={pointsConfig.goal}
                  aria-valuenow={Math.min(points, pointsConfig.goal)}
                  className="flex h-3 overflow-hidden rounded-full bg-muted"
                >
                  <div className="h-full bg-primary" style={{ width: goalShare(points) }} />
                  {waitingPoints > 0 && (
                    <div
                      className="h-full bg-primary/35"
                      style={{
                        width: goalShare(Math.min(waitingPoints, pointsConfig.goal - points)),
                      }}
                    />
                  )}
                </div>
                <p className="text-sm text-muted-foreground">
                  {points >= pointsConfig.goal
                    ? "Goal reached."
                    : `${String(pointsConfig.goal - points)} points to go.`}
                  {waiting.length > 0 &&
                    ` ${String(waiting.length)} ${waiting.length === 1 ? "proof is" : "proofs are"} waiting for review, worth ${String(waitingPoints)} points${
                      waitingReviewers.length > 0 ? `, with ${waitingReviewers.join(", ")}.` : "."
                    }`}
                </p>
                {onPath && (
                  <div className="flex flex-wrap gap-2">
                    <Button asChild size="sm">
                      <Link href="/tasks">Find a task</Link>
                    </Button>
                    {waiting.length > 0 && (
                      <Button asChild size="sm" variant="ghost">
                        <Link href="/proofs">See my proofs</Link>
                      </Button>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {showsPoints && (
            <Card>
              <CardContent className="flex flex-col gap-4">
                <CardTitle>Points compared to others</CardTitle>
                <PointsChart bars={chartBars(ranking, profile.displayName, userId)} />
              </CardContent>
            </Card>
          )}
        </div>

        <div className="flex flex-col gap-6 lg:col-span-5">
          {!profile.excluded && (
            <Card>
              <CardContent>
                <UserPicker users={people} current={userId} />
              </CardContent>
            </Card>
          )}
          <Card>
            <CardContent className="flex flex-col gap-2">
              <CardTitle>History</CardTitle>
              <CompletedTasks entries={completed.entries} />
            </CardContent>
          </Card>
          {isOwnProfile && (
            <Card>
              <CardContent className="flex flex-col items-start gap-4">
                <CardTitle>Settings</CardTitle>
                <section className="w-full">
                  <h3 className="mb-2 text-sm font-bold">Notifications</h3>
                  <DesktopNotifications vapidPublicKey={env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? null} />
                </section>
                <Link
                  href={ipaUrl.href}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 text-sm font-bold text-foreground underline underline-offset-4"
                >
                  Manage your account (FreeIPA)
                  <ExternalLink aria-hidden="true" className="size-4" />
                </Link>
                <SignOutButton variant="outline" />
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </Page>
  );
};

function goalShare(value: number): string {
  return `${String(Math.max(0, Math.min(100, (value / pointsConfig.goal) * 100)))}%`;
}

const Stat: FC<{
  label: string;
  highlight?: boolean;
  children: ReactNode;
}> = ({ label, highlight = false, children }) => (
  <div
    className={
      highlight
        ? "flex flex-col gap-1 rounded-2xl border border-brand-ink/20 bg-brand-soft p-3 shadow-card"
        : "flex flex-col gap-1 rounded-2xl border border-border bg-card p-3 shadow-card"
    }
  >
    <dt className="text-xs font-bold">{label}</dt>
    <dd className="font-mono text-xl tabular-nums sm:text-2xl">{children}</dd>
  </div>
);

function chartBars(
  ranking: ReadonlyArray<LeaderboardRow>,
  name: string,
  userId: string,
): Array<PointsBar> {
  const top = ranking.slice(0, CHART_SIZE);
  const own = ranking.find((row) => row.user.id === userId);
  const shown = top.some((row) => row.user.id === userId)
    ? top
    : [
        ...top,
        own ?? {
          user: {
            id: userId,
            displayName: name,
          },
          totalPoints: 0,
        },
      ];

  return shown.map((row) => ({
    name: row.user.displayName,
    points: row.totalPoints,
    selected: row.user.id === userId,
  }));
}

export default UserPage;
