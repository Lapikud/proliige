import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { z } from "zod";
import type { FeedCursor } from "~/domain/feed";
import type { LeaderboardRow } from "~/domain/points";
import { userCanExcludeOtherUsers, userCanManagePixels, userCanSubmitProof } from "~/domain/rules";
import type { User, UserProfileView } from "~/domain/user";
import {
  feedService,
  leaderboardService,
  proofService,
  recognitionService,
  userService,
} from "~/infra";
import { getUser } from "~/lib/user";

export const findProfile = cache(async (userId: string) => {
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

export async function loadProfile(
  { id: userId, excluded }: UserProfileView,
  cursor: FeedCursor | null,
) {
  const viewer = await getUser();

  const [ranking, completed, badges, management, ownProofs] = await Promise.all([
    leaderboardService.listLeaderboard(viewer, { limit: 1000 }),
    feedService.listFeed(viewer, {
      cursor,
      authorId: userId,
      includeExcludedAuthor: true,
    }),
    recognitionService.listEarnedBadges(viewer, userId),
    loadManagement(viewer, userId),
    loadOwnProofs(viewer, userId),
  ]);

  const isOwnProfile = viewer?.id === userId;

  return {
    ranking,
    completed,
    badges,
    management,
    ownProofs,
    isOwnProfile,
    standing: findStanding(ranking, userId),
    showsPoints: !excluded && (!isOwnProfile || ownProofs !== null),
    canExclude: userCanExcludeOtherUsers(viewer),
  };
}

function findStanding(ranking: ReadonlyArray<LeaderboardRow>, userId: string) {
  const index = ranking.findIndex((row) => row.user.id === userId);
  const row = ranking[index];

  return {
    rank: index + 1,
    crowned: index === 0 && (row?.totalPoints ?? 0) > 0,
    points: row?.totalPoints ?? 0,
    approved: row?.approvedProofs ?? 0,
  };
}

async function loadOwnProofs(viewer: User | null, userId: string) {
  if (viewer?.id !== userId || !userCanSubmitProof(viewer)) {
    return null;
  }

  const [entries, reviewers] = await Promise.all([
    proofService.listMyProofs(viewer),
    proofService.listReviewers(viewer),
  ]);

  return {
    entries,
    reviewers,
  };
}

async function loadManagement(admin: User | null, userId: string) {
  if (!userCanManagePixels(admin)) {
    return null;
  }

  const [awards, proofs, badges, eligible] = await Promise.all([
    leaderboardService.listAwards(admin, userId),
    proofService.listUserProofs(admin, userId),
    recognitionService.listBadges(admin),
    recognitionService.listEligibleRecipients(admin),
  ]);

  return {
    awards,
    proofs,
    badges,
    canRecognize: userId !== admin.id && eligible.some(({ id }) => id === userId),
  };
}
