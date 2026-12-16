import type { FC } from "react";
import type { LeaderboardRow } from "~/domain/points";
import { type PublicUserView, toPublicUser } from "~/domain/user";
import { Card, CardContent } from "~/components/ui/card";
import { UserPicker } from "./userPicker";

interface Props {
  readonly ranking: ReadonlyArray<LeaderboardRow>;
  readonly profile: PublicUserView;
}

export const PeopleCard: FC<Props> = ({ ranking, profile }) => {
  const ranked = ranking.map((row) => row.user);

  const people = ranked.some(({ id }) => id === profile.id)
    ? ranked
    : [...ranked, toPublicUser(profile)];

  return (
    <Card>
      <CardContent>
        <UserPicker users={people} current={profile.id} />
      </CardContent>
    </Card>
  );
};
