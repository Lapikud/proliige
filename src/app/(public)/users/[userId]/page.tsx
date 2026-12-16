import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { FC } from "react";
import { BadgesCard } from "./_components/badgesCard";
import { ChartCard } from "./_components/chartCard";
import { ExclusionControl } from "./_components/exclusionControl";
import { GoalCard } from "./_components/goalCard";
import { HistoryCard } from "./_components/historyCard";
import { PeopleCard } from "./_components/peopleCard";
import { PointsHistory } from "./_components/pointsHistory";
import { SettingsCard } from "./_components/settingsCard";
import { Standing } from "./_components/standing";
import { MyProofs } from "./_components/myProofs";
import { UserAvatar } from "~/components/ui/avatar";
import { Page } from "~/components/ui/page";
import { decodeFeedCursor } from "~/domain/feed";
import { toPublicUser } from "~/domain/user";
import { findProfile, loadProfile } from "./data";
import { formatDate } from "~/lib/utils";

export async function generateMetadata({
  params,
}: PageProps<"/users/[userId]">): Promise<Metadata> {
  const { userId } = await params;
  const profile = await findProfile(userId);

  return { title: profile?.displayName ?? "User" };
}

const UserPage: FC<PageProps<"/users/[userId]">> = async ({ params, searchParams }) => {
  const { userId } = await params;
  const { before } = await searchParams;
  const cursor = decodeFeedCursor(typeof before === "string" ? before : null);
  const profile = await findProfile(userId);

  if (profile === null) {
    notFound();
  }

  const {
    ranking,
    standing,
    badges,
    completed,
    ownProofs,
    management,
    isOwnProfile,
    showsPoints,
    canExclude,
  } = await loadProfile(profile, cursor);

  return (
    <Page
      title={profile.displayName}
      description={describeProfile(profile.excluded)}
      actions={
        <div className="flex items-center gap-2">
          {canExclude && <ExclusionControl userId={profile.id} excluded={profile.excluded} />}
          <UserAvatar
            name={profile.displayName}
            className="size-14 text-lg ring-2 ring-foreground"
            crowned={standing.crowned}
          />
        </div>
      }
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="flex flex-col gap-6 lg:col-span-7">
          <BadgesCard badges={badges} />
          {showsPoints && (
            <>
              <Standing {...standing} of={ranking.length} />
              <GoalCard points={standing.points} proofs={ownProofs?.entries} />
            </>
          )}

          {ownProofs && <MyProofs {...ownProofs} />}

          {showsPoints && <ChartCard ranking={ranking} profile={profile} />}
        </div>

        <div className="flex flex-col gap-6 lg:col-span-5">
          {!profile.excluded && <PeopleCard ranking={ranking} profile={profile} />}
          {management ? (
            <PointsHistory user={toPublicUser(profile)} {...management} />
          ) : (
            <HistoryCard userId={profile.id} completed={completed} paged={cursor !== null} />
          )}
          {isOwnProfile && <SettingsCard />}
        </div>
      </div>
    </Page>
  );
};

const describeProfile = (excluded: boolean) =>
  excluded ? "Not on the public leaderboard" : `Points as of ${formatDate(new Date())}`;

export default UserPage;
