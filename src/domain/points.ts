import type { PublicUserView } from "./user";

interface Award {
  readonly id: string;
  readonly points: number;
  readonly awardedAt: Date;
  readonly awardedByName: string | null;
  readonly reversedAt: Date | null;
  readonly offFeed: boolean;
}

export interface ProofAward extends Award {
  readonly kind: "proof";
  readonly proofId: string;
  readonly taskTitle: string;
}

export interface RecognitionAward extends Award {
  readonly kind: "recognition";
  readonly recognitionId: string;
  readonly takenBackByName: string | null;
  readonly description: string;
  readonly descriptionMarkdown: boolean;
  readonly badgeLabels: ReadonlyArray<string>;
  readonly links: ReadonlyArray<{ readonly title: string; readonly url: string }>;
}

export type PointsAward = ProofAward | RecognitionAward;

export interface LeaderboardRow {
  readonly user: PublicUserView;
  readonly totalPoints: number;
  readonly approvedProofs: number;
}

export function compareLeaderboardRows(a: LeaderboardRow, b: LeaderboardRow): number {
  if (a.totalPoints !== b.totalPoints) {
    return b.totalPoints - a.totalPoints;
  }

  return a.user.displayName.localeCompare(b.user.displayName);
}
