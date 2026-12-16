import type { FC } from "react";
import type { LeaderboardRow } from "~/domain/points";
import type { PublicUserView } from "~/domain/user";
import { Card, CardContent, CardTitle } from "~/components/ui/card";
import { type PointsBar, PointsChart } from "./pointsChart";

const chartSize = 8;

interface Props {
  readonly ranking: ReadonlyArray<LeaderboardRow>;
  readonly profile: PublicUserView;
}

export const ChartCard: FC<Props> = ({ ranking, profile }) => (
  <Card>
    <CardContent className="flex flex-col gap-4">
      <CardTitle>Points compared to others</CardTitle>
      <PointsChart bars={chartBars(ranking, profile)} />
    </CardContent>
  </Card>
);

function chartBars(
  ranking: ReadonlyArray<LeaderboardRow>,
  profile: PublicUserView,
): Array<PointsBar> {
  const top = ranking.slice(0, chartSize);

  const own = ranking.find(({ user }) => user.id === profile.id) ?? {
    user: profile,
    totalPoints: 0,
  };

  const shown = top.some(({ user }) => user.id === profile.id) ? top : [...top, own];

  return shown.map(({ user, totalPoints }) => ({
    name: user.displayName,
    points: totalPoints,
    selected: user.id === profile.id,
  }));
}
