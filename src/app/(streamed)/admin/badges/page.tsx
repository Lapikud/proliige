import type { Metadata } from "next";
import type { FC } from "react";
import { BadgeCreator } from "~/components/admin/badgeCreator";
import { BadgeList } from "./_components/list";
import { Page } from "~/components/ui/page";
import { userCanReviewProofs } from "~/domain/rules";
import { recognitionService } from "~/infra";
import { requireUser } from "~/lib/user";

export const metadata: Metadata = { title: "Badges" };

const BadgesPage: FC = async () => {
  const badges = await recognitionService.listBadges(await requireUser(userCanReviewProofs));

  return (
    <Page
      title="Badges"
      back={{
        href: "/admin",
        label: "Manage",
      }}
      description="Badges you can give when you recognize a contribution."
      actions={<BadgeCreator />}
    >
      <BadgeList badges={badges} />
    </Page>
  );
};

export default BadgesPage;
