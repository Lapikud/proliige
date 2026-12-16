import type { ComponentProps, FC } from "react";
import { EarnedBadges } from "~/components/badges/earnedBadges";
import { Card, CardContent, CardTitle } from "~/components/ui/card";

export const BadgesCard: FC<ComponentProps<typeof EarnedBadges>> = ({ badges }) =>
  badges.length > 0 && (
    <Card>
      <CardContent className="flex flex-col gap-3">
        <CardTitle>Badges</CardTitle>
        <EarnedBadges badges={badges} />
      </CardContent>
    </Card>
  );
