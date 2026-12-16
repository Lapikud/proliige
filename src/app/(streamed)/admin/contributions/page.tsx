import type { Metadata } from "next";
import type { FC } from "react";
import { RecognizeButton } from "~/components/admin/recognizeButton";
import { RecognizePanel } from "./_components/recognizePanel";
import { FeedList } from "~/components/feed/list";
import { toFeedEntryView } from "~/lib/feedView";
import { Page } from "~/components/ui/page";
import { encodeFeedCursor, recognitionFilter } from "~/domain/feed";
import { userCanReviewProofs } from "~/domain/rules";
import { feedService, recognitionService } from "~/infra";
import { requireUser } from "~/lib/user";

export const metadata: Metadata = { title: "Contributions" };

const ContributionsPage: FC = async () => {
  const user = await requireUser(userCanReviewProofs);

  const [page, recipients, badges] = await Promise.all([
    feedService.listFeed(user, {
      cursor: null,
      categoryId: recognitionFilter,
    }),
    recognitionService.listEligibleRecipients(user),
    recognitionService.listBadges(user),
  ]);

  const others = recipients.filter(({ id }) => id !== user.id);

  return (
    <Page
      title="Contributions"
      back={{
        href: "/admin",
        label: "Manage",
      }}
      description="Give pixels points for something they did without a task."
      actions={
        <div className="lg:hidden">
          <RecognizeButton recipients={others} badges={badges} />
        </div>
      }
    >
      <div className="grid items-start gap-6 lg:grid-cols-12">
        <div className="mx-auto w-full max-w-xl min-w-0 lg:col-span-7 lg:max-w-none">
          <FeedList
            key={page.entries[0]?.proofId}
            initialEntries={page.entries.map((item) => toFeedEntryView(item))}
            initialCursor={page.nextCursor && encodeFeedCursor(page.nextCursor)}
            canReact
            canModerate
            viewerId={user.id}
            badges={badges}
            categoryId={recognitionFilter}
            categoryName="Contributions"
            leaderId={null}
          />
        </div>
        <aside aria-label="Recognize a contribution" className="hidden lg:col-span-5 lg:block">
          <RecognizePanel recipients={others} badges={badges} />
        </aside>
      </div>
    </Page>
  );
};

export default ContributionsPage;
